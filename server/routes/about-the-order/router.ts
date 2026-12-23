import { Router } from 'express'
import { Services } from '../../services'
import { createFeatureRouter } from '../routeHelpers'
import OrderTypeController from './order-type/controller'
import SentenceTypeController from './sentence-type/controller'
import HdcController from './hdc/controller'
import PilotController from './pilot/controller'
import IsspController from './issp/controller'
import PrarrController from './prarr/controller'
import OffenceTypeController from './offence-type/controller'
import PoliceAreaController from './police-area/controller'
import HardStopController from './hard-stop/controller'
import DapolMissedInErrorController from './dapol-missed-in-error/controller'
import HdcPauseController from './hdc-pause/controller'
import AboutTheOrderCheckAnswersController from './check-your-answers/controller'
import paths from '../../constants/paths'

const createAboutTheOrderRouter = (
  services: Pick<Services, 'monitoringConditionsStoreService' | 'monitoringConditionsUpdateService'>,
): Router => {
  const { router, get, viewUpdate } = createFeatureRouter(paths.MONITORING_CONDITIONS.BASE_URL)

  const { monitoringConditionsStoreService, monitoringConditionsUpdateService } = services

  const orderTypeController = new OrderTypeController(
    monitoringConditionsStoreService,
    monitoringConditionsUpdateService,
  )
  const sentenceTypeController = new SentenceTypeController(
    monitoringConditionsStoreService,
    monitoringConditionsUpdateService,
  )
  const hdcController = new HdcController(monitoringConditionsStoreService)
  const hdcPauseController = new HdcPauseController(monitoringConditionsStoreService)
  const pilotController = new PilotController(monitoringConditionsStoreService)
  const dapolMissedInErrorController = new DapolMissedInErrorController(monitoringConditionsStoreService)
  const offenceTypeController = new OffenceTypeController(monitoringConditionsStoreService)
  const isspController = new IsspController(monitoringConditionsStoreService, monitoringConditionsUpdateService)
  const hardStopController = new HardStopController(monitoringConditionsStoreService)
  const prarrController = new PrarrController(monitoringConditionsStoreService, monitoringConditionsUpdateService)
  const policeAreaController = new PoliceAreaController(monitoringConditionsStoreService)

  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.ORDER_TYPE, orderTypeController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.SENTENCE_TYPE, sentenceTypeController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.HDC, hdcController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.HDC_PAUSE, hdcPauseController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PILOT, pilotController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PATHFINDER_PROGRAMME, pilotController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.DAPOL_MISSED_IN_ERROR, dapolMissedInErrorController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.OFFENCE_TYPE, offenceTypeController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.ISSP, isspController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PRARR, prarrController)
  viewUpdate(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.POLICE_AREA, policeAreaController)
  get(paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.HARD_STOP, hardStopController.view)

  return router
}

export default createAboutTheOrderRouter

export const createAboutTheOrderCheckYourAnswersRouter = (
  services: Pick<Services, 'taskListService' | 'orderChecklistService' | 'sectionService'>,
): Router => {
  const { router, viewUpdate } = createFeatureRouter(paths.ABOUT_THE_ORDER.BASE_URL)

  const { taskListService, orderChecklistService, sectionService } = services

  viewUpdate(
    paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS,
    new AboutTheOrderCheckAnswersController(taskListService, orderChecklistService, sectionService),
  )

  return router
}
