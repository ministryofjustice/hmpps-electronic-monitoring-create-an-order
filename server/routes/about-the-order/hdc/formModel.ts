import { z } from 'zod'
import MonitoringConditionsModel from '../../monitoring-conditions/model'

export const HdcFormDataModel = z.object({
  action: z.string(),
  hdc: MonitoringConditionsModel.shape.hdc,
})

export default HdcFormDataModel
