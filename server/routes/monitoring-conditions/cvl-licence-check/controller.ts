import { Request, RequestHandler, Response } from 'express'
import constructModel from './viewModel'
import paths from '../../../constants/paths'

export default class CvlLicenceCheckController {
  view: RequestHandler = async (req: Request, res: Response) => {
    const cvlApprovalDate = req.order!.cvlLicenceApproval
    const model = constructModel(cvlApprovalDate)
    res.render('pages/order/monitoring-conditions/order-type-description/cvl-licence-found', model)
  }

  update: RequestHandler = async (req: Request, res: Response) => {
    const order = req.order!
      res.redirect(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.SENTENCE_TYPE.replace(':orderId', order.id))
    }
  }
