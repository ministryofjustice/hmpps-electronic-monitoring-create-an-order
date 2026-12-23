import { Request, RequestHandler, Response } from 'express'
import MonitoringConditionsStoreService from '../../monitoring-conditions/monitoringConditionsStoreService'
import constructModel from './viewModel'
import { ValidationResult } from '../../../models/Validation'
import { SentenceTypeFormDataModel } from './formModel'
import paths from '../../../constants/paths'
import { validationErrors } from '../../../constants/validationErrors'
import MonitoringConditionsBaseController from '../../monitoring-conditions/base/monitoringConditionBaseController'
import MonitoringConditionsUpdateService from '../../monitoring-conditions/monitoringConditionsService'

export default class SentenceTypeController extends MonitoringConditionsBaseController {
  constructor(
    readonly montoringConditionsStoreService: MonitoringConditionsStoreService,
    readonly monitoringConditionsService: MonitoringConditionsUpdateService,
  ) {
    super(montoringConditionsStoreService, monitoringConditionsService)
  }

  view: RequestHandler = async (req: Request, res: Response): Promise<void> => {
    const order = req.order!
    let monitoringConditions = await this.montoringConditionsStoreService.getMonitoringConditions(order)
    if (!monitoringConditions.orderType) {
      const notifyingOrganisation = req.order?.interestedParties?.notifyingOrganisation
      if (notifyingOrganisation === 'PRISON' || notifyingOrganisation === 'YOUTH_CUSTODY_SERVICE') {
        await this.montoringConditionsStoreService.updateOrderType(order, { orderType: 'POST_RELEASE' })
        monitoringConditions = await this.montoringConditionsStoreService.getMonitoringConditions(order)
      }
    }

    const errors = req.flash('validationErrors') as unknown as ValidationResult
    const notifyingOrganisation = order.interestedParties?.notifyingOrganisation || undefined
    const model = constructModel(monitoringConditions.orderType, monitoringConditions, errors, notifyingOrganisation)

    res.render('pages/order/about-the-order/sentence-type', model)
  }

  update: RequestHandler = async (req: Request, res: Response): Promise<void> => {
    const order = req.order!
    const formData = SentenceTypeFormDataModel.parse(req.body)

    if (formData.sentenceType === null || formData.sentenceType === undefined) {
      req.flash('validationErrors', [
        {
          error: validationErrors.monitoringConditions.sentenceTypeRequired,
          field: 'sentenceType',
          focusTarget: 'sentenceType',
        },
      ])
      res.redirect(paths.ABOUT_THE_ORDER.SENTENCE_TYPE.replace(':orderId', order.id))
      return
    }

    if (formData.action === 'continue') {
      await this.montoringConditionsStoreService.updateSentenceType(order, {
        sentenceType: formData.sentenceType,
      })

      const monitoringConditions = await this.montoringConditionsStoreService.getMonitoringConditions(order)

      if (monitoringConditions.orderType === 'POST_RELEASE') {
        switch (formData.sentenceType) {
          case 'STANDARD_DETERMINATE_SENTENCE':
            res.redirect(paths.ABOUT_THE_ORDER.HDC.replace(':orderId', order.id))
            return
          case 'DTO':
            res.redirect(paths.ABOUT_THE_ORDER.ISSP.replace(':orderId', order.id))
            return
          default:
            res.redirect(paths.ABOUT_THE_ORDER.PRARR.replace(':orderId', order.id))
            return
        }
      }

      if (monitoringConditions.orderType === 'COMMUNITY') {
        switch (formData.sentenceType) {
          case 'COMMUNITY_YRO':
            res.redirect(paths.ABOUT_THE_ORDER.ISSP.replace(':orderId', order.id))
            return
          default:
            await super.UpdateMonitoringConditionAndGoToMonitoringTypePage(order, req, res)
            return
        }
      }

      if (monitoringConditions.orderType === 'BAIL') {
        res.redirect(paths.ABOUT_THE_ORDER.ISSP.replace(':orderId', order.id))
        return
      }

      await super.UpdateMonitoringConditionAndGoToMonitoringTypePage(order, req, res)
    }
  }
}
