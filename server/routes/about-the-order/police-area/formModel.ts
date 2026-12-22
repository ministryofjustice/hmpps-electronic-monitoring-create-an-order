import { z } from 'zod'
import MonitoringConditionsModel from '../../monitoring-conditions/model'

export const PoliceAreaFormDataModel = z.object({
  action: z.string(),
  policeArea: MonitoringConditionsModel.shape.policeArea,
})

export default PoliceAreaFormDataModel
