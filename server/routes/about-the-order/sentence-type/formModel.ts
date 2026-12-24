import { z } from 'zod'
import MonitoringConditionsModel from '../../monitoring-conditions/model'

export const SentenceTypeFormDataModel = z.object({
  action: z.string(),
  sentenceType: MonitoringConditionsModel.shape.sentenceType,
})

export default SentenceTypeFormDataModel
