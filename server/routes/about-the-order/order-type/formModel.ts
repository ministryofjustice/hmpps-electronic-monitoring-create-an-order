import { z } from 'zod'
import MonitoringConditionsModel from '../../monitoring-conditions/model'

export const OrderTypeFormDataModel = z.object({
  action: z.string(),
  orderType: MonitoringConditionsModel.shape.orderType,
})

export default OrderTypeFormDataModel
