import { Router } from 'express'
import { Services } from '../../services'
import { createFeatureRouter } from '../routeHelpers'
import MonitoringTypeController from './monitoring-type/controller'
import TypesOfMonitoringNeededController from './types-of-monitoring-needed/controller'
import InstallationLocationController from './installation-location/controller'
import InstallationAppointmentController from './installation-appointment/controller'
import TrailMonitoringController from './trail/controller'
import AttendanceMonitoringAddToListController from './attendance-monitoring/controller'
import AlcoholMonitoringController from './alcohol/controller'
import CurfewDayOfReleaseController from './curfew-day-of-release/controller'
import CurfewReleaseDateController from './curfew-release-date/controller'
import CurfewConditionsController from './curfew-conditions/controller'
import CurfewAdditionalDetailsController from './curfew-additional-details/controller'
import CurfewTimetableQuestionController from './curfew-timetable-question/controller'
import CurfewTimetableController from './curfew-timetable/controller'
import EnforcementZoneAddToListController from './enforcement-zone/controller'
import MonitoringConditionsCheckAnswersController from './check-your-answers/controller'
import RemoveMonitoringTypeController from './remove-monitoring-type/controller'
import paths from '../../constants/paths'
import CvlLicenceCheckController from './cvl-licence-check/controller'

const createMonitoringConditionsRouter = (
  services: Pick<
    Services,
    | 'monitoringConditionsStoreService'
    | 'monitoringConditionsUpdateService'
    | 'taskListService'
    | 'removeMonitoringTypeService'
    | 'installationLocationService'
    | 'installationAppointmentService'
    | 'trailMonitoringService'
    | 'attendanceMonitoringAddToListService'
    | 'alcoholMonitoringService'
    | 'curfewReleaseDateService'
    | 'curfewConditionsService'
    | 'curfewAdditionalDetailsService'
    | 'curfewTimetableService'
    | 'auditService'
    | 'zoneAddToListService'
    | 'orderChecklistService'
    | 'sectionService'
  >,
): Router => {
  const { router, get, post, viewUpdate } = createFeatureRouter(paths.MONITORING_CONDITIONS.BASE_URL)

  const {
    monitoringConditionsStoreService,
    monitoringConditionsUpdateService,
    taskListService,
    removeMonitoringTypeService,
    installationLocationService,
    installationAppointmentService,
    trailMonitoringService,
    attendanceMonitoringAddToListService,
    alcoholMonitoringService,
    curfewReleaseDateService,
    curfewConditionsService,
    curfewAdditionalDetailsService,
    curfewTimetableService,
    auditService,
    zoneAddToListService,
    orderChecklistService,
    sectionService,
  } = services

  const cvlLicenceCheckController = new CvlLicenceCheckController(
    monitoringConditionsStoreService,
    monitoringConditionsUpdateService,
  )
  const monitoringTypeController = new MonitoringTypeController()
  const typesOfMonitoringNeededController = new TypesOfMonitoringNeededController(taskListService)
  const removeMonitoringTypeController = new RemoveMonitoringTypeController(removeMonitoringTypeService)
  const installationLocationController = new InstallationLocationController(
    installationLocationService,
    taskListService,
  )
  const installationAppointmentController = new InstallationAppointmentController(
    installationAppointmentService,
    taskListService,
  )
  const trailMonitoringController = new TrailMonitoringController(trailMonitoringService)
  const attendanceMonitoringAddToListController = new AttendanceMonitoringAddToListController(
    attendanceMonitoringAddToListService,
  )
  const alcoholMonitoringController = new AlcoholMonitoringController(alcoholMonitoringService)
  const curfewDayOfReleaseController = new CurfewDayOfReleaseController(curfewReleaseDateService)
  const curfewReleaseDateController = new CurfewReleaseDateController(curfewReleaseDateService)
  const curfewConditionsController = new CurfewConditionsController(curfewConditionsService)
  const curfewAdditionalDetailsController = new CurfewAdditionalDetailsController(curfewAdditionalDetailsService)
  const curfewTimetableQuestionController = new CurfewTimetableQuestionController(curfewTimetableService)
  const curfewTimetableController = new CurfewTimetableController(curfewTimetableService)
  const zoneControllerAddToList = new EnforcementZoneAddToListController(auditService, zoneAddToListService)
  const monitoringConditionsCheckYourAnswersController = new MonitoringConditionsCheckAnswersController(
    taskListService,
    orderChecklistService,
    sectionService,
  )

  viewUpdate(paths.MONITORING_CONDITIONS.CVL_IMPORT_CHECK, cvlLicenceCheckController)
  viewUpdate(
    paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.TYPES_OF_MONITORING_NEEDED,
    typesOfMonitoringNeededController,
  )
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.MONITORING_TYPE, monitoringTypeController)
  viewUpdate(paths.MONITORING_CONDITIONS.REMOVE_MONITORING_TYPE, removeMonitoringTypeController)
  viewUpdate(paths.MONITORING_CONDITIONS.INSTALLATION_LOCATION, installationLocationController)
  viewUpdate(paths.MONITORING_CONDITIONS.INSTALLATION_APPOINTMENT, installationAppointmentController)
  viewUpdate(paths.MONITORING_CONDITIONS.TRAIL, trailMonitoringController)
  get(paths.MONITORING_CONDITIONS.ATTENDANCE_ADD_TO_LIST, attendanceMonitoringAddToListController.new)
  get(paths.MONITORING_CONDITIONS.ATTENDANCE_ITEM_ADD_TO_LIST, attendanceMonitoringAddToListController.view)
  post(paths.MONITORING_CONDITIONS.ATTENDANCE_ADD_TO_LIST, attendanceMonitoringAddToListController.update)
  post(paths.MONITORING_CONDITIONS.ATTENDANCE_ITEM_ADD_TO_LIST, attendanceMonitoringAddToListController.update)
  viewUpdate(paths.MONITORING_CONDITIONS.ALCOHOL, alcoholMonitoringController)
  viewUpdate(paths.MONITORING_CONDITIONS.CURFEW_DAY_OF_RELEASE, curfewDayOfReleaseController)
  viewUpdate(paths.MONITORING_CONDITIONS.CURFEW_RELEASE_DATE, curfewReleaseDateController)
  viewUpdate(paths.MONITORING_CONDITIONS.CURFEW_CONDITIONS, curfewConditionsController)
  viewUpdate(paths.MONITORING_CONDITIONS.CURFEW_ADDITIONAL_DETAILS, curfewAdditionalDetailsController)
  viewUpdate(paths.MONITORING_CONDITIONS.CURFEW_TIMETABLE_QUESTION, curfewTimetableQuestionController)
  viewUpdate(paths.MONITORING_CONDITIONS.CURFEW_TIMETABLE, curfewTimetableController)
  get(paths.MONITORING_CONDITIONS.ZONE_NEW_ITEM, zoneControllerAddToList.new)
  get(paths.MONITORING_CONDITIONS.ZONE_ADD_TO_LIST, zoneControllerAddToList.view)
  post(paths.MONITORING_CONDITIONS.ZONE_ADD_TO_LIST, zoneControllerAddToList.update)
  viewUpdate(paths.MONITORING_CONDITIONS.CHECK_YOUR_ANSWERS, monitoringConditionsCheckYourAnswersController)

  return router
}

export default createMonitoringConditionsRouter
