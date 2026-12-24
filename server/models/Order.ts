import z from 'zod'
import AddressModel from './Address'
import AlcoholMonitoringModel from './AlcoholMonitoring'
import AttachmentModel from './Attachment'
import AttendanceMonitoringModel from './AttendanceMonitoring'
import DeviceWearerContactDetailsModel from './ContactDetails'
import CurfewConditionsModel from './CurfewConditions'
import CurfewReleaseDateModel from './CurfewReleaseDate'
import CurfewTimetableModel from './CurfewTimetable'
import DeviceWearerModel from './DeviceWearer'
import DeviceWearerResponsibleAdultModel from './DeviceWearerResponsibleAdult'
import EnforcementZoneModel from './EnforcementZone'
import InstallationAndRiskModel from './InstallationAndRisk'
import MonitoringConditionsModel from './MonitoringConditions'
import TrailMonitoringModel from './TrailMonitoring'
import InterestedPartiesModel from './InterestedParties'
import ProbationDeliveryUnitModel from './ProbationDeliveryUnit'
import VariationDetailsModel from './VariationDetails'
import InstallationLocationModel from './InstallationLocation'
import InstallationAppointmentModel from './InstallationAppointment'
import OrderParametersModel from './OrderParametersModel'
import DapoClauseModel from './DapoClause'
import OffenceModel from './Offence'
import MappaModel from './MappaModel'
import DetailsOfInstallationModel from './DetailsOfInstallation'
import OffenceAdditionalDetailsModel from './OffenceOtherInfo'
import StatusUpdateReasonModel from './StatusUpdateReason'

export const OrderStatusEnum = z.enum(['IN_PROGRESS', 'ERROR', 'SUBMITTED', 'REJECTED'])
export const VariationTypesEnum = z.enum([
  'VARIATION',
  'REINSTALL_AT_DIFFERENT_ADDRESS',
  'REINSTALL_DEVICE',
  'REVOCATION',
  'END_MONITORING',
])
export const OrderTypeEnum = z.enum(['REQUEST', 'REJECTED', 'AMEND_ORIGINAL_REQUEST', ...VariationTypesEnum.options])

export const DataDictionaryVersionEnum = z.enum(['DDV4', 'DDV5', 'DDV6', 'DDV7'])
const OrderModel = z.object({
  id: z.string().uuid(),
  status: OrderStatusEnum,
  canAmend: z.boolean().default(false),
  fmsResultId: z.string().uuid().nullable().optional(),
  type: OrderTypeEnum,
  amendmentSourceType: OrderTypeEnum.optional(),
  deviceWearer: DeviceWearerModel,
  addresses: z.array(AddressModel),
  deviceWearerResponsibleAdult: DeviceWearerResponsibleAdultModel.nullable(),
  contactDetails: DeviceWearerContactDetailsModel,
  enforcementZoneConditions: z.array(EnforcementZoneModel),
  additionalDocuments: z.array(AttachmentModel),
  installationAndRisk: InstallationAndRiskModel.nullable(),
  monitoringConditions: MonitoringConditionsModel,
  monitoringConditionsTrail: TrailMonitoringModel.nullable(),
  mandatoryAttendanceConditions: z.array(AttendanceMonitoringModel),
  monitoringConditionsAlcohol: AlcoholMonitoringModel.nullable().optional(),
  curfewReleaseDateConditions: CurfewReleaseDateModel.nullable().optional(),
  curfewConditions: CurfewConditionsModel.nullable().optional(),
  curfewTimeTable: CurfewTimetableModel.optional(),
  interestedParties: InterestedPartiesModel.nullable(),
  probationDeliveryUnit: ProbationDeliveryUnitModel.nullable().optional(),
  variationDetails: VariationDetailsModel.nullable(),
  isValid: z.boolean().optional().default(false),
  fmsResultDate: z.string().datetime().optional().nullable(),
  installationLocation: InstallationLocationModel.nullable().optional(),
  installationAppointment: InstallationAppointmentModel.nullable().optional(),
  dataDictionaryVersion: DataDictionaryVersionEnum,
  orderParameters: OrderParametersModel.nullable().optional(),
  dapoClauses: z.array(DapoClauseModel),
  offences: z.array(OffenceModel),
  mappa: MappaModel.nullable().optional(),
  detailsOfInstallation: DetailsOfInstallationModel.nullable().optional(),
  offenceAdditionalDetails: OffenceAdditionalDetailsModel.nullable().optional(),
  submittedBy: z.string().nullable().optional(),
  versionId: z.string().uuid(),
  lastUpdatedBy: z.string().nullable().optional(),
  lastUpdatedDateTime: z.string().datetime({ offset: true }).nullable().optional(),
  isOwner: z.boolean().default(true),
  isSentencingAct: z.boolean().nullable().optional(),
  statusUpdates: z
    .array(
      z.object({
        id: z.string().uuid(),
        versionId: z.string().uuid(),
        status: z.enum(['REJECTED', 'ACCEPTED']),
        datetimeOfStatusChange: z.string().datetime(),
        statusUpdateReasons: z.array(StatusUpdateReasonModel),
      }),
    )
    .nullable()
    .optional(),
  riskCheck: z.string().nullable().optional(),
  cvlLicenceApprovalDateTime: z.string().nullable().optional(),
})

export type Order = z.infer<typeof OrderModel>
export type OrderStatus = z.infer<typeof OrderStatusEnum>
export type DataDictionaryVersion = z.infer<typeof DataDictionaryVersionEnum>
export type OrderType = z.infer<typeof OrderTypeEnum>
export default OrderModel
