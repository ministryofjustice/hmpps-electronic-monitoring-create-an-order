import { Request, RequestHandler, Response } from 'express'
import { OrderService } from '../services'
import type { TelemetryEvents, TelemetryService } from '../services/telemetryService'
import paths from '../constants/paths'
import { CreateOrderFormDataParser } from '../models/form-data/order'
import ConfirmationPageViewModel from '../models/view-models/confirmationPage'
import FeatureFlags from '../utils/featureFlags'
import isVariationType from '../utils/order/isVariationType'
import { isStartDateInPast } from '../utils/order/orderStartDate'
import TimelineModel from '../models/view-models/timelineModel'
import SectionService from '../services/sectionsService'
import FeatureFlagService from '../services/featureFlagService'
import { SanitisedError } from '../sanitisedError'
import {
  canCreateOrderVersion,
  getOrderChangeBlockedMessage,
  getServiceRequestTypeFlowBlockedMessage,
  shouldShowServiceRequestTypeQuestions,
  ORDER_CHANGE_STATUS_CHANGED_MESSAGE,
} from '../utils/orderVersionEligibility'
import StatusUpdateService from '../routes/status-updates/service'
import getIneligibleMonitoringConditionsErrors from '../utils/order/ineligibleMonitoringConditions'

export default class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly sectionService: SectionService,
    private readonly statusUpdateService: StatusUpdateService,
    private readonly telemetryService: TelemetryService,
    private readonly featureFlagService: FeatureFlagService,
  ) {}

  create: RequestHandler = async (req: Request, res: Response) => {
    const formData = CreateOrderFormDataParser.parse(req.body)
    if (FeatureFlags.getInstance().get('SERVICE_REQUEST_TYPE_ENABLED') && formData.type === 'VARIATION') {
      res.redirect(paths.VARIATION.CREATE_VARIATION)
      return
    }

    const order = await this.orderService.createOrder({ accessToken: res.locals.user.token, data: formData })
    res.redirect(paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION.replace(':orderId', order.id))
  }

  createVariation: RequestHandler = async (req: Request, res: Response) => {
    const { action } = req.body
    const orderId = req.params.orderId as string
    const order = req.order!

    if (action === 'continue') {
      if (!order.canAmend) {
        req.flash('submissionError', getOrderChangeBlockedMessage())
        res.redirect(paths.ORDER.SUMMARY.replace(':orderId', orderId))
        return
      }

      if (order.type === 'REJECTED' && !order.amendmentSourceType) {
        req.flash('submissionError', getServiceRequestTypeFlowBlockedMessage(order))
        res.redirect(paths.ORDER.SUMMARY.replace(':orderId', orderId))
        return
      }

      try {
        if (
          shouldShowServiceRequestTypeQuestions(order) &&
          FeatureFlags.getInstance().get('SERVICE_REQUEST_TYPE_ENABLED')
        ) {
          res.redirect(paths.ORDER.IS_ADDRESS_CHANGE.replace(':orderId', orderId))
          return
        }

        const amendment = await this.orderService.amendOrder({
          orderId,
          accessToken: res.locals.user.token,
        })

        if (amendment.outcome === 'REJECTED' || !isStartDateInPast(amendment.order)) {
          res.redirect(paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION.replace(':orderId', orderId))
        } else {
          res.redirect(`/order/${orderId}/summary`)
        }
      } catch (error) {
        if ((error as SanitisedError).status !== 409) throw error

        req.flash('submissionError', ORDER_CHANGE_STATUS_CHANGED_MESSAGE)
        res.redirect(paths.ORDER.SUMMARY.replace(':orderId', orderId))
      }
    }
  }

  summary: RequestHandler = async (req: Request, res: Response) => {
    const order = req.order!
    const versionId = req.params.versionId as string

    const errors = req.flash('submissionError')
    const error = errors && errors.length > 0 ? errors[0] : undefined
    const isStaleProcessingError =
      error === getOrderChangeBlockedMessage() && (order.canAmend || order.status === 'IN_PROGRESS')
    const cohort = res.locals.user.cohort?.cohort

    const completedOrderVersions = await this.orderService.getVersionInformations({
      orderId: order.id,
      accessToken: res.locals.user.token,
    })
    const statusUpdates = await this.statusUpdateService.getStatusUpdates({
      orderId: order.id,
      accessToken: res.locals.user.token,
    })
    const currentVersion = order.versionId
    let isMostRecentVersion: boolean = true
    if (versionId && completedOrderVersions.length > 0) {
      isMostRecentVersion = currentVersion === completedOrderVersions[0].versionId
    }
    const isNewOrderVariation =
      isVariationType(order.type) && isMostRecentVersion && completedOrderVersions.length === 1

    const sections = await this.sectionService.getSectionsForOrder(order, versionId, isNewOrderVariation, cohort)

    const flagEntityId = res.locals.user.username ?? order.id
    const submissionEnabled = await this.featureFlagService.isEnabled('submission-enabled', flagEntityId, {}, true)
    const submissionDisabledMessage = submissionEnabled
      ? ''
      : await this.featureFlagService.getVariantMessage('submission-disabled-message', flagEntityId)
    res.render('pages/order/summary', {
      order: req.order,
      sections,
      submissionEnabled,
      submissionDisabledMessage,
      error: isStaleProcessingError ? ORDER_CHANGE_STATUS_CHANGED_MESSAGE : error,
      createNewOrderVersionEnabled: isMostRecentVersion,

      timelineItems: TimelineModel.mapToTimelineItems(
        res.locals.content!,
        statusUpdates,
        completedOrderVersions,
        order.id,
        currentVersion,
      ),
      isMostRecentVersion,
      isVariationType: isVariationType(order.type),
      isOrderRejected: order.status === 'REJECTED',
      canCreateOrderVersion: canCreateOrderVersion(order),
      orderChangeBlockedMessage: getOrderChangeBlockedMessage(),
      returnReasonsUrl: versionId
        ? paths.ORDER.RETURN_REASONS_VERSION.replace(':orderId', order.id).replace(':versionId', versionId)
        : paths.ORDER.RETURN_REASONS.replace(':orderId', order.id),
    })
  }

  confirmEdit: RequestHandler = async (req: Request, res: Response) => {
    if ((req.order!.status === 'SUBMITTED' || req.order!.status === 'REJECTED') && !canCreateOrderVersion(req.order!)) {
      res.redirect(paths.ORDER.SUMMARY.replace(':orderId', req.order!.id))
      return
    }

    const viewModel = ConfirmationPageViewModel.construct(req.order!)

    res.render('pages/order/edit-confirm', {
      ...viewModel,
    })
  }

  confirmDelete: RequestHandler = async (req: Request, res: Response) => {
    const order = req.order!

    res.render('pages/order/delete-confirm', {
      order,
    })
  }

  delete: RequestHandler = async (req: Request, res: Response) => {
    const order = req.order!
    const { action } = req.body

    if (action === 'continue') {
      const result = await this.orderService.deleteOrder({
        orderId: order.id,
        accessToken: res.locals.user.token,
      })

      if (result.ok) {
        res.redirect(paths.ORDER.DELETE_SUCCESS)
      } else {
        req.flash('deletionErrors', result.error)
        res.redirect(paths.ORDER.DELETE_FAILED)
      }
    } else {
      res.redirect(paths.ORDER.SUMMARY.replace(':orderId', order.id))
    }
  }

  deleteFailed: RequestHandler = async (req: Request, res: Response) => {
    const errors = req.flash('deletionErrors')

    res.render('pages/order/delete-failed', { errors })
  }

  deleteSuccess: RequestHandler = async (req: Request, res: Response) => {
    res.render('pages/order/delete-success')
  }

  submit: RequestHandler = async (req: Request, res: Response) => {
    const submissionStartedAt = performance.now()
    const order = req.order!
    const getDurationMs = () => Math.round(performance.now() - submissionStartedAt)

    const ineligibleErrors = getIneligibleMonitoringConditionsErrors(order)
    if (ineligibleErrors.length > 0) {
      this.telemetryService.trackEvent('order_submission_attempt', {
        outcome: 'blocked',
        reason: 'ineligible_monitoring_conditions',
        orderType: order.type,
        durationMs: getDurationMs(),
      })
      req.flash('submissionError', ineligibleErrors[0])
      res.redirect(paths.ORDER.SUMMARY.replace(':orderId', order.id))
      return
    }

    const result = await this.orderService
      .submitOrder({
        orderId: order.id,
        accessToken: res.locals.user.token,
      })
      .catch(error => {
        this.telemetryService.trackEvent('order_submission_attempt', {
          outcome: 'failure',
          reason: 'unexpected_error',
          orderType: order.type,
          durationMs: getDurationMs(),
        })
        throw error
      })

    let properties: TelemetryEvents['order_submission_attempt']
    if (result.submitted) {
      properties = {
        outcome: 'success',
        orderType: order.type,
        durationMs: getDurationMs(),
      }
    } else {
      const eventDetails = {
        orderType: order.type,
        durationMs: getDurationMs(),
      }
      switch (result.type) {
        case 'alreadySubmitted':
          properties = { outcome: 'blocked', reason: 'already_submitted', ...eventDetails }
          break
        case 'incomplete':
          properties = { outcome: 'blocked', reason: 'incomplete', ...eventDetails }
          break
        case 'errorStatus':
          properties = { outcome: 'failure', reason: 'error_status', ...eventDetails }
          break
        case 'partialSuccess':
          properties = { outcome: 'partial_success', reason: 'attachments_to_serco_failed', ...eventDetails }
          break
        default:
          properties = { outcome: 'failure', reason: 'unexpected_error', ...eventDetails }
      }
    }

    this.telemetryService.trackEvent('order_submission_attempt', properties)

    if (result.submitted) {
      res.redirect(paths.ORDER.SUBMIT_SUCCESS.replace(':orderId', order.id))
    } else if (result.type === 'alreadySubmitted' || result.type === 'incomplete') {
      req.flash('submissionError', result.error)
      res.redirect(paths.ORDER.SUMMARY.replace(':orderId', order.id))
    } else if (result.type === 'errorStatus') {
      res.redirect(paths.ORDER.SUBMIT_FAILED.replace(':orderId', order.id))
    } else if (result.type === 'partialSuccess') {
      res.redirect(paths.ORDER.SUBMIT_PARTIAL_SUCCESS.replace(':orderId', order.id))
    } else {
      req.flash('submissionError', 'Something unexpected happened. Please try again in a few minutes.')
      res.redirect(paths.ORDER.SUMMARY.replace(':orderId', order.id))
    }
  }

  submitFailed: RequestHandler = async (req: Request, res: Response) => {
    const errors = req.flash('validationErrors')

    res.render('pages/order/submit-failed', { errors })
  }

  submitPartialSuccess: RequestHandler = async (req: Request, res: Response) => {
    const errors = req.flash('validationErrors')
    res.render('pages/order/submit-partial-success', { errors })
  }

  submitSuccess: RequestHandler = async (req: Request, res: Response) => {
    const orderId = req.params.orderId as string
    const orderType = req.order!.type

    res.render('pages/order/submit-success', {
      orderId,
      isVariation: isVariationType(orderType),
    })
  }

  assignOrderOwner: RequestHandler = async (req: Request, res: Response) => {
    const orderId = req.params.orderId as string

    await this.orderService.assignOrderOwnerToUser({
      orderId,
      accessToken: res.locals.user.token,
    })

    res.redirect(paths.ORDER.SUMMARY.replace(':orderId', orderId))
  }
}
