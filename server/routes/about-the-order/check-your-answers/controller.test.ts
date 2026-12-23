import { createMockRequest, createMockResponse } from '../../../../test/mocks/mockExpress'
import { createInterestedParties, createMonitoringConditions, getMockOrder } from '../../../../test/mocks/mockOrder'
import paths from '../../../constants/paths'
import TaskListService from '../../../services/taskListService'
import AboutTheOrderCheckAnswersController from './controller'
import OrderChecklistService from '../../../services/orderChecklistService'
import SectionService from '../../../services/sectionsService'

jest.mock('../../../data/hmppsAuditClient')
jest.mock('../../../services/sectionsService')

describe('AboutTheOrderCheckAnswersController', () => {
  const taskListService = {
    getNextCheckYourAnswersPage: jest.fn(),
    getNextPage: jest.fn(),
  } as unknown as jest.Mocked<TaskListService>
  const checklistService = {
    updateChecklist: jest.fn(),
  } as unknown as jest.Mocked<OrderChecklistService>
  const sectionService = {
    checkBlankVariationOrNewOrder: jest.fn().mockResolvedValue(true),
  } as unknown as jest.Mocked<SectionService>
  let controller: AboutTheOrderCheckAnswersController

  beforeEach(() => {
    jest.clearAllMocks()
    controller = new AboutTheOrderCheckAnswersController(taskListService, checklistService, sectionService)
  })

  describe('view', () => {
    it('renders the about the order answers', async () => {
      const order = getMockOrder({
        monitoringConditions: createMonitoringConditions({
          startDate: null,
          endDate: null,
          sentenceType: 'EPP',
          issp: 'NO',
          hdc: 'YES',
          prarr: 'YES',
          pilot: 'GPS_ACQUISITIVE_CRIME_HOME_DETENTION_CURFEW',
        }),
        interestedParties: createInterestedParties({ notifyingOrganisation: 'PRISON' }),
      })
      const req = createMockRequest({ order })
      const res = createMockResponse()

      await controller.view(req, res, jest.fn())

      expect(sectionService.checkBlankVariationOrNewOrder).toHaveBeenCalledWith(order, 'ABOUT_THE_ORDER')
      expect(res.render).toHaveBeenCalledWith('pages/order/about-the-order/check-your-answers', {
        aboutTheOrder: [
          {
            key: {
              text: 'What type of sentence has the device wearer been given?',
            },
            value: {
              text: 'Section 227/228 Extended Sentence for Public Protection (EPP)',
            },
            actions: {
              items: [
                {
                  href: paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.SENTENCE_TYPE.replace(':orderId', order.id),
                  text: 'Change',
                  visuallyHiddenText: 'what type of sentence has the device wearer been given?',
                },
              ],
            },
          },
          {
            key: {
              text: 'Is the device wearer on a Home Detention Curfew (HDC)?',
            },
            value: {
              text: 'Yes',
            },
            actions: {
              items: [
                {
                  href: paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.HDC.replace(':orderId', order.id),
                  text: 'Change',
                  visuallyHiddenText: 'is the device wearer on a home detention curfew (hdc)?',
                },
              ],
            },
          },
          {
            key: {
              text: 'Is the device wearer on the Intensive Supervision and Surveillance Programme (ISSP)?',
            },
            value: {
              text: 'No',
            },
            actions: {
              items: [
                {
                  href: paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.ISSP.replace(':orderId', order.id),
                  text: 'Change',
                  visuallyHiddenText:
                    'is the device wearer on the intensive supervision and surveillance programme (issp)?',
                },
              ],
            },
          },
          {
            key: {
              text: 'What pathfinder or programme is the device wearer part of?',
            },
            value: {
              text: 'GPS acquisitive crime (EMAC)',
            },
            actions: {
              items: [
                {
                  href: paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PATHFINDER_PROGRAMME.replace(
                    ':orderId',
                    order.id,
                  ),
                  text: 'Change',
                  visuallyHiddenText: 'what pathfinder or programme is the device wearer part of?',
                },
              ],
            },
          },
          {
            key: {
              text: 'Has the device wearer been released on a Presumptive Risk Assessed Release Review (P-RARR)?',
            },
            value: {
              text: 'Yes',
            },
            actions: {
              items: [
                {
                  href: paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PRARR.replace(':orderId', order.id),
                  text: 'Change',
                  visuallyHiddenText:
                    'has the device wearer been released on a presumptive risk assessed release review (p-rarr)?',
                },
              ],
            },
          },
        ],
        submittedDate: undefined,
        goToNextSectionNavigation: true,
      })
    })
  })

  describe('update', () => {
    it('marks the section as checked and goes to the next page', async () => {
      const order = getMockOrder({ status: 'IN_PROGRESS' })
      const req = createMockRequest({ order, body: { action: 'continue' } })
      const res = createMockResponse()
      taskListService.getNextPage.mockReturnValue('/next')

      await controller.update(req, res, jest.fn())

      expect(checklistService.updateChecklist).toHaveBeenCalledWith(`${order.id}-${order.versionId}`, 'ABOUT_THE_ORDER')
      expect(taskListService.getNextPage).toHaveBeenCalledWith('CHECK_ANSWERS_ABOUT_THE_ORDER', order, {}, undefined)
      expect(res.redirect).toHaveBeenCalledWith('/next')
    })

    it('goes to the next check your answers page for submitted orders', async () => {
      const order = getMockOrder({ status: 'SUBMITTED' })
      const req = createMockRequest({ order, body: { action: 'continue' } })
      const res = createMockResponse()
      taskListService.getNextCheckYourAnswersPage.mockReturnValue('/next-cya')

      await controller.update(req, res, jest.fn())

      expect(res.redirect).toHaveBeenCalledWith('/next-cya')
    })

    it('returns to the order summary when the action is back', async () => {
      const order = getMockOrder()
      const req = createMockRequest({ order, body: { action: 'back' } })
      const res = createMockResponse()
      res.locals.orderSummaryUri = paths.ORDER.SUMMARY.replace(':orderId', order.id)

      await controller.update(req, res, jest.fn())

      expect(res.redirect).toHaveBeenCalledWith(paths.ORDER.SUMMARY.replace(':orderId', order.id))
    })
  })
})
