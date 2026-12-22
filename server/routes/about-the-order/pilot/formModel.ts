import { z } from 'zod'
import MonitoringConditionsModel from '../../monitoring-conditions/model'

export const PilotFormDataModel = z.object({
  action: z.string(),
  pilot: MonitoringConditionsModel.shape.pilot,
})

export default PilotFormDataModel
