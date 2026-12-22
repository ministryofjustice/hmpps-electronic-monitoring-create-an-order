import { z } from 'zod'
import MonitoringConditionsModel from '../../monitoring-conditions/model'

const OffenceTypeFormDataModel = z.object({
  action: z.string(),
  offenceType: MonitoringConditionsModel.shape.offenceType,
})

export default OffenceTypeFormDataModel
