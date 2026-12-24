import { Request, Response } from 'express'
import paths from '../../../constants/paths'
import { Order } from '../../../models/Order'
import MonitoringConditionsUpdateService from '../monitoringConditionsService'
import MonitoringConditionsStoreService from '../monitoringConditionsStoreService'
import anyConditionCompleted from '../../../utils/order/anyConditionCompleted'

export default abstract class MonitoringConditionsBaseController {
  constructor(
    protected readonly montoringConditionsStoreService: MonitoringConditionsStoreService,
    protected readonly monitoringConditionsService: MonitoringConditionsUpdateService,
  ) {}

  async UpdateMonitoringConditionAndGoToMonitoringTypePage(
    order: Order,
    req: Request,
    res: Response,
    nextPage: string | null = null,
  ) {
    const data = await this.montoringConditionsStoreService.getMonitoringConditions(order)
    // clear any existing start and end date
    data.startDate = null
    data.endDate = null
    await this.monitoringConditionsService.updateMonitoringConditions({
      data,
      accessToken: res.locals.user.token,
      orderId: order.id,
    })
    if (!anyConditionCompleted(order)) {
      req.flash('redirect', 'true')
    }
    if (nextPage) res.redirect(nextPage)
    else res.redirect(paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS.replace(':orderId', order.id))
  }
}
