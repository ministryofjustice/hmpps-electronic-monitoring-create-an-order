import { Request, RequestHandler, Response } from 'express'
import MonitoringConditionsStoreService from '../../monitoring-conditions/monitoringConditionsStoreService'
import constructModel from './viewModel'
import { OrderTypeFormDataModel } from './formModel'
import paths from '../../../constants/paths'
import { ValidationResult } from '../../../models/Validation'
import { validationErrors } from '../../../constants/validationErrors'
import MonitoringConditionsBaseController from '../../monitoring-conditions/base/monitoringConditionBaseController'
import MonitoringConditionsUpdateService from '../../monitoring-conditions/monitoringConditionsService'
import { notifyingOrganisationCourts } from '../../../models/NotifyingOrganisation'
import TaskListService from '../../../services/taskListService'

export default class OrderTypeController extends MonitoringConditionsBaseController {
  constructor(
    readonly montoringConditionsStoreService: MonitoringConditionsStoreService,
    readonly monitoringConditionsService: MonitoringConditionsUpdateService,
    private readonly taskListService: TaskListService,
  ) {
    super(montoringConditionsStoreService, monitoringConditionsService)
  }

  view: RequestHandler = async (req: Request, res: Response) => {
    const order = req.order!
    const versionId = req.params.versionId as string
    const monitoringConditions = await this.montoringConditionsStoreService.getMonitoringConditions(order)

    const notifyingOrganisation = req.order?.interestedParties?.notifyingOrganisation
    if (!notifyingOrganisation) {
      // Throw error for now as this will not be possible in the future
      // Should figure out what behaviour we want if it isn't set
      throw new Error('notifyingOrganisation not set')
    }

    if (notifyingOrganisation === 'PRISON' || notifyingOrganisation === 'YOUTH_CUSTODY_SERVICE') {
      this.montoringConditionsStoreService.updateOrderType(order, { orderType: 'POST_RELEASE' })
      res.redirect(paths.ABOUT_THE_ORDER.SENTENCE_TYPE.replace(':orderId', order.id))
      return
    }

    if (notifyingOrganisation === 'PROBATION') {
      const errors = req.flash('validationErrors') as unknown as ValidationResult
      const model = constructModel(notifyingOrganisation, monitoringConditions, errors)

      res.render('pages/order/about-the-order/order-type', model)
      return
    }

    const nextPage = this.taskListService.getNextPage('ORDER_TYPE_DESCRIPTIONS_ORDER_TYPE', order, {}, versionId)
    if (notifyingOrganisation === 'HOME_OFFICE') {
      await this.montoringConditionsStoreService.updateOrderType(order, { orderType: 'IMMIGRATION' })
      await super.UpdateMonitoringConditionAndGoToMonitoringTypePage(order, req, res, nextPage)
      return
    }
    if (notifyingOrganisationCourts.includes(notifyingOrganisation)) {
      await this.montoringConditionsStoreService.updateOrderType(order, { orderType: 'BAIL' })
      await this.montoringConditionsStoreService.updateField(order, 'pilot', 'DOMESTIC_ABUSE_PROTECTION_ORDER')
      await super.UpdateMonitoringConditionAndGoToMonitoringTypePage(order, req, res, nextPage)
    }
  }

  update: RequestHandler = async (req: Request, res: Response) => {
    const order = req.order!
    const formData = OrderTypeFormDataModel.parse(req.body)

    if (formData.orderType === null || formData.orderType === undefined) {
      req.flash('validationErrors', [
        {
          error: validationErrors.monitoringConditions.orderTypeRequired,
          field: 'orderType',
          focusTarget: 'orderType',
        },
      ])
      res.redirect(paths.ABOUT_THE_ORDER.ORDER_TYPE.replace(':orderId', order.id))
      return
    }
    await this.montoringConditionsStoreService.updateOrderType(order, formData)

    switch (formData.orderType) {
      case 'POST_RELEASE':
      case 'COMMUNITY':
      case 'BAIL':
        res.redirect(paths.ABOUT_THE_ORDER.SENTENCE_TYPE.replace(':orderId', order.id))
        return
      case 'IMMIGRATION':
      case 'CIVIL':
        await super.UpdateMonitoringConditionAndGoToMonitoringTypePage(order, req, res)
        return
      default:
        res.redirect(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.MONITORING_TYPE.replace(':orderId', order.id))
    }
  }
}
