import { z } from 'zod'
import MonitoringConditionsModel from '../../monitoring-conditions/model'

export const IsspFormDataModel = z.object({
  action: z.string(),
  issp: MonitoringConditionsModel.shape.issp,
})

export default IsspFormDataModel
