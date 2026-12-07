import { Request, RequestHandler, Response } from 'express'
import constructModel from './viewModel'
import MonitoringConditionsBaseController from '../base/monitoringConditionBaseController'

export default class CvlLicenceCheckController extends MonitoringConditionsBaseController {
  view: RequestHandler = async (req: Request, res: Response) => {
    const cvlApprovalDate = req.order!.cvlLicenceApprovalDateTime
    const model = constructModel(cvlApprovalDate)
    res.render('pages/order/monitoring-conditions/order-type-description/cvl-licence-found', model)
  }

  update: RequestHandler = async (req: Request, res: Response) => {
    const order = req.order!
    await super.UpdateMonitoringConditionAndGoToMonitoringTypePage(order, req, res)
  }
}
