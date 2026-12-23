import type { NextFunction, Request, Response } from 'express'
import OrderTypeController from './controller'
import { createMockRequest, createMockResponse } from '../../../../test/mocks/mockExpress'
import MonitoringConditionsStoreService from '../../monitoring-conditions/monitoringConditionsStoreService'
import InMemoryStore from '../../store/inMemoryStore'
import { MonitoringConditions } from '../../monitoring-conditions/model'
import { getMockOrder } from '../../../../test/mocks/mockOrder'
import { Order } from '../../../models/Order'
import { InterestedParties } from '../../../models/InterestedParties'
import { OrderTypeModel } from './viewModel'
import { NotifyingOrganisation } from '../../../models/NotifyingOrganisation'
import paths from '../../../constants/paths'
import RestClient from '../../../data/restClient'
import MonitoringConditionsUpdateService from '../../monitoring-conditions/monitoringConditionsService'
import TaskListService from '../../../services/taskListService'

jest.mock('../../monitoring-conditions/monitoringConditionsStoreService')

const createInterestedParties = (overrides: Partial<InterestedParties> = {}): InterestedParties => {
  return {
    notifyingOrganisation: 'PROBATION',
    notifyingOrganisationName: '',
    notifyingOrganisationEmail: '',
    responsibleOfficerName: '',
    responsibleOfficerPhoneNumber: '',
    responsibleOrganisation: 'HOME_OFFICE',
    responsibleOrganisationRegion: '',
    responsibleOrganisationEmail: '',
    ...overrides,
  }
}

describe('order type controller', () => {
  let mockDataStore: InMemoryStore
  let mockMonitoringConditionsStoreService: jest.Mocked<MonitoringConditionsStoreService>
  let mockOrder: Order
  let req: Request
  let res: Response
  let next: NextFunction
  let mockRestClient: jest.Mocked<RestClient>
  let mockService: jest.Mocked<MonitoringConditionsUpdateService>
  const taskListService = {
    getNextCheckYourAnswersPage: jest.fn(),
    getNextPage: jest.fn(),
  } as unknown as jest.Mocked<TaskListService>
  beforeEach(() => {
    mockDataStore = new InMemoryStore()
    mockMonitoringConditionsStoreService = new MonitoringConditionsStoreService(
      mockDataStore,
    ) as jest.Mocked<MonitoringConditionsStoreService>
    mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({})

    mockOrder = getMockOrder()
    mockOrder.interestedParties = createInterestedParties()
    mockRestClient = new RestClient('cemoApi', {
      url: '',
      timeout: { response: 0, deadline: 0 },
      agent: { timeout: 0 },
    }) as jest.Mocked<RestClient>
    mockService = new MonitoringConditionsUpdateService(
      mockRestClient,
    ) as jest.Mocked<MonitoringConditionsUpdateService>

    mockService.updateMonitoringConditions = jest.fn()
    req = createMockRequest()
    req.order = mockOrder
    req.flash = jest.fn()
    res = createMockResponse()
    next = jest.fn()
  })

  it('should render the correct view', async () => {
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    expect(res.render).toHaveBeenCalledWith('pages/order/about-the-order/order-type', expect.anything())
  })

  it('should construct the correct model when there is no data in the store', async () => {
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    expect(res.render).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ orderType: { value: '' }, errorSummary: null }),
    )
  })

  it('should construct the correct model when there is data in the store', async () => {
    const data: MonitoringConditions = { orderType: 'COMMUNITY' }
    mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue(data)

    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    expect(res.render).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        orderType: { value: 'COMMUNITY' },
        errorSummary: null,
      }),
    )
  })

  it('should construct the correct model when there are errors', async () => {
    req.flash = jest.fn().mockReturnValueOnce([
      {
        error: 'Select the order type',
        field: 'orderType',
        focusTarget: 'orderType',
      },
    ])
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    expect(res.render).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        orderType: { value: '', error: { text: 'Select the order type' } },
        errorSummary: {
          errorList: [{ href: '#orderType', text: 'Select the order type' }],
          titleText: 'There is a problem',
        },
      }),
    )
  })

  it('should construct the correct model when notifying org is probation', async () => {
    mockOrder.interestedParties = createInterestedParties({ notifyingOrganisation: 'PROBATION' })
    req.order = mockOrder
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    const expectedViewObject: OrderTypeModel = {
      orderTypeQuestions: [
        {
          question: 'License',
          hint: 'Monitoring is a condition of being released from prison following a custodial sentence.',
          value: 'POST_RELEASE',
        },
        {
          question: 'Court order',
          hint: 'Monitoring is a condition of a court order where they were convicted of a crime, but are serving it in the community rather than a prison.',
          value: 'COMMUNITY',
        },
      ],
      orderType: { value: '' },
      errorSummary: null,
    }

    expect(res.render).toHaveBeenCalledWith(expect.anything(), expectedViewObject)
  })

  it('should save order type and redirect if notifyingOrg is prison', async () => {
    mockOrder.interestedParties = createInterestedParties({ notifyingOrganisation: 'PRISON' })
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    expect(mockMonitoringConditionsStoreService.updateOrderType).toHaveBeenCalledWith(mockOrder, {
      orderType: 'POST_RELEASE',
    })

    expect(res.redirect).toHaveBeenCalledWith(paths.ABOUT_THE_ORDER.SENTENCE_TYPE.replace(':orderId', mockOrder.id))
  })

  it('should save order type and redirect if notifyingOrg is ycs', async () => {
    mockOrder.interestedParties = createInterestedParties({ notifyingOrganisation: 'YOUTH_CUSTODY_SERVICE' })
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    expect(mockMonitoringConditionsStoreService.updateOrderType).toHaveBeenCalledWith(mockOrder, {
      orderType: 'POST_RELEASE',
    })

    expect(res.redirect).toHaveBeenCalledWith(paths.ABOUT_THE_ORDER.SENTENCE_TYPE.replace(':orderId', mockOrder.id))
  })

  it('should render the order type page when notifyingOrg is probation', async () => {
    mockOrder.interestedParties = createInterestedParties({ notifyingOrganisation: 'PROBATION' })
    req.order = mockOrder
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    const expectedViewObject: OrderTypeModel = {
      orderTypeQuestions: [
        {
          question: 'License',
          hint: 'Monitoring is a condition of being released from prison following a custodial sentence.',
          value: 'POST_RELEASE',
        },
        {
          question: 'Court order',
          hint: 'Monitoring is a condition of a court order where they were convicted of a crime, but are serving it in the community rather than a prison.',
          value: 'COMMUNITY',
        },
      ],
      orderType: { value: '' },
      errorSummary: null,
    }

    expect(res.render).toHaveBeenCalledWith('pages/order/about-the-order/order-type', expectedViewObject)
  })

  it.each<{ notifyingOrg: NotifyingOrganisation }>([
    { notifyingOrg: 'CIVIL_COUNTY_COURT' },
    { notifyingOrg: 'CROWN_COURT' },
    { notifyingOrg: 'SCOTTISH_COURT' },
    { notifyingOrg: 'YOUTH_COURT' },
    { notifyingOrg: 'MILITARY_COURT' },
    { notifyingOrg: 'FAMILY_COURT' },
    { notifyingOrg: 'MAGISTRATES_COURT' },
  ])('courts: should save order type and redirect if notifyingOrg %s', async ({ notifyingOrg }) => {
    mockOrder.interestedParties = createInterestedParties({ notifyingOrganisation: notifyingOrg })
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    expect(mockMonitoringConditionsStoreService.updateOrderType).toHaveBeenCalledWith(mockOrder, {
      orderType: 'BAIL',
    })

    expect(res.redirect).toHaveBeenCalledWith(
      paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS.replace(':orderId', mockOrder.id),
    )
  })

  it('should save order type and redirect if notifyingOrg is home office', async () => {
    mockOrder.interestedParties = createInterestedParties({ notifyingOrganisation: 'HOME_OFFICE' })
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.view(req, res, next)

    expect(mockMonitoringConditionsStoreService.updateOrderType).toHaveBeenCalledWith(mockOrder, {
      orderType: 'IMMIGRATION',
    })
    expect(res.redirect).toHaveBeenCalledWith(
      paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS.replace(':orderId', mockOrder.id),
    )
  })

  it('should save the form to storage when the action is continue', async () => {
    req.body = {
      action: 'continue',
      orderType: 'CIVIL',
    }
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.update(req, res, next)

    expect(mockMonitoringConditionsStoreService.updateOrderType).toHaveBeenCalled()
  })

  it('should redirect to view with errors when orderType is missing', async () => {
    req.body = {
      action: 'continue',
    }
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.update(req, res, next)

    expect(res.redirect).toHaveBeenCalledWith(paths.ABOUT_THE_ORDER.ORDER_TYPE.replace(':orderId', mockOrder.id))
  })

  it('should flash the request with the correct errors when orderType is missing', async () => {
    req.body = {
      action: 'continue',
    }
    const controller = new OrderTypeController(mockMonitoringConditionsStoreService, mockService, taskListService)

    await controller.update(req, res, next)

    expect(req.flash).toHaveBeenCalledWith('validationErrors', [
      { error: 'Select the order type', field: 'orderType', focusTarget: 'orderType' },
    ])
  })
})
