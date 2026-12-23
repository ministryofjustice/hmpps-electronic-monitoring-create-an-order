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
  services: Pick<
    Services,
    | 'monitoringConditionsStoreService'
    | 'monitoringConditionsUpdateService'
    | 'taskListService'
    | 'orderChecklistService'
    | 'sectionService'
  >,
): Router => {
  const { router, get, viewUpdate } = createFeatureRouter(paths.ABOUT_THE_ORDER.BASE_URL)

  const {
    monitoringConditionsStoreService,
    monitoringConditionsUpdateService,
    taskListService,
    orderChecklistService,
    sectionService,
  } = services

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

  viewUpdate(paths.ABOUT_THE_ORDER.ORDER_TYPE, orderTypeController)
  viewUpdate(paths.ABOUT_THE_ORDER.SENTENCE_TYPE, sentenceTypeController)
  viewUpdate(paths.ABOUT_THE_ORDER.HDC, hdcController)
  viewUpdate(paths.ABOUT_THE_ORDER.HDC_PAUSE, hdcPauseController)
  viewUpdate(paths.ABOUT_THE_ORDER.PILOT, pilotController)
  viewUpdate(paths.ABOUT_THE_ORDER.PATHFINDER_PROGRAMME, pilotController)
  viewUpdate(paths.ABOUT_THE_ORDER.DAPOL_MISSED_IN_ERROR, dapolMissedInErrorController)
  viewUpdate(paths.ABOUT_THE_ORDER.OFFENCE_TYPE, offenceTypeController)
  viewUpdate(paths.ABOUT_THE_ORDER.ISSP, isspController)
  viewUpdate(paths.ABOUT_THE_ORDER.PRARR, prarrController)
  viewUpdate(paths.ABOUT_THE_ORDER.POLICE_AREA, policeAreaController)
  get(paths.ABOUT_THE_ORDER.HARD_STOP, hardStopController.view)
  viewUpdate(
    paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS,
    new AboutTheOrderCheckAnswersController(taskListService, orderChecklistService, sectionService),
  )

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

export default createAboutTheOrderRouter
