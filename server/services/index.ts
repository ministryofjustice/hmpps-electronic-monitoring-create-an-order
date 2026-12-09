import { dataAccess } from '../data'
import AddressService from './addressService'
import AlcoholMonitoringService from '../routes/monitoring-conditions/alcohol/service'
import AttachmentService from '../routes/attachments/service'
import AttendanceMonitoringAddToListService from '../routes/monitoring-conditions/attendance-monitoring/service'
import AuditService from './auditService'
import ContactDetailsService from '../routes/contact-information/contact-details/service'
import CurfewConditionsService from '../routes/monitoring-conditions/curfew-conditions/service'
import CurfewReleaseDateService from '../routes/monitoring-conditions/curfew-release-date/service'
import CurfewTimetableService from '../routes/monitoring-conditions/curfew-timetable/service'
import DeviceWearerResponsibleAdultService from '../routes/about-the-device-wearer/responsible-adult/service'
import DeviceWearerService from '../routes/about-the-device-wearer/device-wearer/service'
import EnforcementZoneAddToListService from '../routes/monitoring-conditions/enforcement-zone/service'
import InterestedPartiesService from '../routes/contact-information/interested-parties/service'
import OrderSearchService from './orderSearchService'
import OrderService from './orderService'
import ApplicationInsightsTelemetryService from './telemetryService'
import TaskListService from './taskListService'
import TrailMonitoringService from '../routes/monitoring-conditions/trail/service'
import VariationService from './variationService'
import ProbationDeliveryUnitService from '../routes/contact-information/probation-delivery-unit/service'
import CurfewAdditionalDetailsService from '../routes/monitoring-conditions/curfew-additional-details/service'
import InstallationLocationService from '../routes/monitoring-conditions/installation-location/service'
import InstallationAppointmentService from '../routes/monitoring-conditions/installation-appointment/service'
import OrderChecklistService from './orderChecklistService'
import { createRedisClient } from '../data/redisClient'
import RedisOrderChecklistStore from '../data/orderChecklistStore/redisOrderChecklistStore'
import config from '../config'
import InMemoryOrderChecklistStore from '../data/orderChecklistStore/inMemoryOrderChecklistStore'
import MonitoringConditionsStoreService from '../routes/monitoring-conditions/monitoringConditionsStoreService'
import InMemoryStore from '../routes/store/inMemoryStore'
import MonitoringConditionsUpdateService from '../routes/monitoring-conditions/monitoringConditionsService'
import RedisStore from '../routes/store/redisStore'
import RemoveMonitoringTypeService from '../routes/monitoring-conditions/remove-monitoring-type/service'
import ServiceRequestTypeService from '../routes/variations/serviceRequestTypeService'
import FmsRequestService from './fmsRequestService'
import FeatureFlagService from './featureFlagService'
import DapoService from '../routes/installation-and-risk/dapo/service'
import OffenceService from '../routes/installation-and-risk/offence/service'
import UserCohortService from './userCohortService'
import RedisCacheService from './cache/redisCacheService'
import { UserCohort } from '../models/UserCohort'
import InMemorCacheService from './cache/inMemoryCacheService'
import MappaService from '../routes/installation-and-risk/mappa/service'
import RiskAtInstallationStoreService from '../routes/installation-and-risk/riskAtInstallationStoreService'
import RiskAtInstallationService from '../routes/installation-and-risk/riskAtInstallationService'
import OffenceOtherInfoService from '../routes/installation-and-risk/offence-other-info/service'
import InterestedPartiesStoreService from '../routes/interested-parties/interestedPartiesStoreService'
import UpdateInterestedPartiesService from '../routes/interested-parties/interestedPartiesService'
import PostcodeService from '../routes/postcode-lookup/postcodeService'
import SentencingActService from '../routes/sentencing-act-selection/SentencingActService'
import SectionService from './sectionsService'
import StatusUpdateService from '../routes/status-updates/service'
import DeviceWearerSearchResultsService from '../routes/about-the-device-wearer/device-wearer-search-results/service'
import DeviceWearerStoreService from '../routes/about-the-device-wearer/store/deviceWearerStoreService'
import DeviceWearerAnswersService from '../routes/about-the-device-wearer/deviceWearerAnswersService'

export const services = () => {
  const { applicationInfo, hmppsAuditClient, cemoApiClient, osDataHubClient } = dataAccess()

  const alcoholMonitoringService = new AlcoholMonitoringService(cemoApiClient)
  const attachmentService = new AttachmentService(cemoApiClient)
  const attendanceMonitoringAddToListService = new AttendanceMonitoringAddToListService(cemoApiClient)
  const auditService = new AuditService(hmppsAuditClient)
  const contactDetailsService = new ContactDetailsService(cemoApiClient)
  const curfewConditionsService = new CurfewConditionsService(cemoApiClient)
  const curfewReleaseDateService = new CurfewReleaseDateService(cemoApiClient)
  const curfewTimetableService = new CurfewTimetableService(cemoApiClient)
  const addressService = new AddressService(cemoApiClient)
  const deviceWearerResponsibleAdultService = new DeviceWearerResponsibleAdultService(cemoApiClient)
  const deviceWearerService = new DeviceWearerService(cemoApiClient)
  const interestedPartiesService = new InterestedPartiesService(cemoApiClient)
  const zoneAddToListService = new EnforcementZoneAddToListService(cemoApiClient)
  const orderSearchService = new OrderSearchService(cemoApiClient)
  const orderService = new OrderService(cemoApiClient)
  const telemetryService = new ApplicationInsightsTelemetryService()
  const orderChecklistService = new OrderChecklistService(
    config.redis.enabled ? new RedisOrderChecklistStore(createRedisClient()) : new InMemoryOrderChecklistStore(),
  )
  const taskListService = new TaskListService()
  const trailMonitoringService = new TrailMonitoringService(cemoApiClient)
  const variationService = new VariationService(cemoApiClient)
  const probationDeliveryUnitService = new ProbationDeliveryUnitService(cemoApiClient)
  const curfewAdditionalDetailsService = new CurfewAdditionalDetailsService(cemoApiClient)
  const installationLocationService = new InstallationLocationService(cemoApiClient)
  const installationAppointmentService = new InstallationAppointmentService(cemoApiClient)
  const store = config.redis.enabled ? new RedisStore(createRedisClient()) : new InMemoryStore()
  const monitoringConditionsStoreService = new MonitoringConditionsStoreService(store)
  const monitoringConditionsUpdateService = new MonitoringConditionsUpdateService(cemoApiClient)
  const removeMonitoringTypeService = new RemoveMonitoringTypeService(cemoApiClient)
  const serviceRequestTypeService = new ServiceRequestTypeService(cemoApiClient)
  const dapoService = new DapoService(cemoApiClient)
  const offenceService = new OffenceService(cemoApiClient)
  const offenceOtherInfoService = new OffenceOtherInfoService(cemoApiClient)

  const mappaService = new MappaService(cemoApiClient)
  const riskAtInstallationService = new RiskAtInstallationService(
    new RiskAtInstallationStoreService(store),
    cemoApiClient,
  )
  const sentencingActService = new SentencingActService(cemoApiClient)

  const interestedPartiesStoreService = new InterestedPartiesStoreService(store)

  const updateInterestedPartiesService = new UpdateInterestedPartiesService(cemoApiClient)

  const deviceWearerAnswersService = new DeviceWearerAnswersService(
    new DeviceWearerStoreService(config.redis.enabled ? new RedisStore(createRedisClient()) : new InMemoryStore()),
    cemoApiClient,
  )

  const postcodeService = new PostcodeService(osDataHubClient)

  const userCohortService = new UserCohortService(
    cemoApiClient,
    config.redis.enabled
      ? new RedisCacheService<UserCohort>(createRedisClient(), 'usertoken:')
      : new InMemorCacheService<UserCohort>(),
  )

  const sectionService = new SectionService(taskListService, orderChecklistService)
  const deviceWearerSearchResultsService = new DeviceWearerSearchResultsService(cemoApiClient)

  const fmsRequestService = new FmsRequestService(cemoApiClient)
  const featureFlagService = new FeatureFlagService(config.apis.flipt)
  const statusUpdateService = new StatusUpdateService(cemoApiClient)
  return {
    featureFlagService,
    alcoholMonitoringService,
    applicationInfo,
    attachmentService,
    attendanceMonitoringAddToListService,
    auditService,
    contactDetailsService,
    curfewReleaseDateService,
    curfewConditionsService,
    curfewAdditionalDetailsService,
    curfewTimetableService,
    addressService,
    deviceWearerResponsibleAdultService,
    deviceWearerService,
    interestedPartiesService,
    orderSearchService,
    orderService,
    telemetryService,
    taskListService,
    trailMonitoringService,
    variationService,
    zoneAddToListService,
    probationDeliveryUnitService,
    installationLocationService,
    installationAppointmentService,
    orderChecklistService,
    monitoringConditionsStoreService,
    monitoringConditionsUpdateService,
    removeMonitoringTypeService,
    serviceRequestTypeService,
    fmsRequestService,
    dapoService,
    offenceService,
    offenceOtherInfoService,
    userCohortService,
    mappaService,
    riskAtInstallationService,
    interestedPartiesStoreService,
    updateInterestedPartiesService,
    postcodeService,
    sectionService,
    sentencingActService,
    deviceWearerSearchResultsService,
    deviceWearerAnswersService,
    statusUpdateService,
  }
}

export type Services = ReturnType<typeof services>
export {
  AlcoholMonitoringService,
  AttachmentService,
  AttendanceMonitoringAddToListService,
  AuditService,
  ContactDetailsService,
  CurfewConditionsService,
  CurfewAdditionalDetailsService,
  CurfewReleaseDateService,
  CurfewTimetableService,
  DeviceWearerResponsibleAdultService,
  DeviceWearerService,
  EnforcementZoneAddToListService,
  OrderSearchService,
  OrderService,
  ApplicationInsightsTelemetryService,
  TrailMonitoringService,
  ProbationDeliveryUnitService,
  InstallationLocationService,
  OrderChecklistService,
  IsRejectionService,
  MonitoringConditionsStoreService,
  MonitoringConditionsUpdateService,
  RemoveMonitoringTypeService,
  ServiceRequestTypeService,
  FmsRequestService,
  DapoService,
  OffenceService,
  OffenceOtherInfoService,
  UserCohortService,
  MappaService,
  SectionService as SectionsService,
  SentencingActService,
  StatusUpdateService,
}
