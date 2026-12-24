import { z } from 'zod'
import MonitoringConditionsModel from '../../monitoring-conditions/model'

export const HdcPauseFormDataModel = z.object({
  action: z.string(),
  hdcPause: MonitoringConditionsModel.shape.hdc,
})

export default HdcPauseFormDataModel
