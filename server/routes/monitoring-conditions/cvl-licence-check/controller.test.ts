import type { NextFunction, Request, Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { getMockOrder } from '../../../../test/mocks/mockOrder'
import CvlLicenceCheckController from './controller'
import InMemoryStore from '../../store/inMemoryStore'
import MonitoringConditionsStoreService from '../monitoringConditionsStoreService'
import RestClient from '../../../data/restClient'
import MonitoringConditionsUpdateService from '../monitoringConditionsService'

jest.mock('../../../services/auditService')
jest.mock('../../../data/hmppsAuditClient')
jest.mock('../../../data/restClient')

const mockId = uuidv4()

describe('Formats cvlLicenceApprovalDateTime Correctly when it is set', () => {
  let controller: CvlLicenceCheckController

  let req: Request
  let res: Response
  let next: NextFunction

  let mockDataStore: InMemoryStore
  let mockStore: jest.Mocked<MonitoringConditionsStoreService>

  let mockRestClient: jest.Mocked<RestClient>
  let mockService: jest.Mocked<MonitoringConditionsUpdateService>

  beforeEach(() => {
    jest.restoreAllMocks()
    mockDataStore = new InMemoryStore()
    mockStore = new MonitoringConditionsStoreService(mockDataStore) as jest.Mocked<MonitoringConditionsStoreService>
    mockRestClient = new RestClient('cemoApi', {
      url: '',
      timeout: { response: 0, deadline: 0 },
      agent: { timeout: 0 },
    }) as jest.Mocked<RestClient>
    mockService = new MonitoringConditionsUpdateService(
      mockRestClient,
    ) as jest.Mocked<MonitoringConditionsUpdateService>
    controller = new CvlLicenceCheckController(mockStore, mockService)

    req = {
      // @ts-expect-error stubbing session
      session: {},
      query: {},
      params: {
        orderId: mockId,
      },
      order: getMockOrder({ id: mockId, cvlLicenceApprovalDateTime: '2026-01-01T06:40:01' }),
      user: {
        username: 'fakeUserName',
        token: 'fakeUserToken',
        authSource: 'auth',
      },
      flash: jest.fn(),
    }

    // @ts-expect-error stubbing res.render
    res = {
      locals: {
        user: {
          username: 'fakeUserName',
          token: 'fakeUserToken',
          authSource: 'nomis',
          userId: 'fakeId',
          name: 'fake user',
          displayName: 'fuser',
          userRoles: ['fakeRole'],
          staffId: 123,
        },
        editable: false,
        orderId: mockId,
      },
      redirect: jest.fn(),
      render: jest.fn(),
    }

    next = jest.fn()
  })

  describe('View cvl licence added info page', () => {
    it('Should render the page with the approval timestamp formatted in the correct way for am.', async () => {
      // When
      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        'pages/order/monitoring-conditions/order-type-description/cvl-licence-found',
        {
          cvlLicenceApprovalDateTime: '1st January 2026 at 6:40am',
        },
      )
    })

    it('Should render the page with the approval timestamp formatted in the correct way for pm.', async () => {
      req = {
        // @ts-expect-error stubbing session
        session: {},
        query: {},
        params: {
          orderId: mockId,
        },
        order: getMockOrder({ id: mockId, cvlLicenceApprovalDateTime: '2026-01-01T16:40:01' }),
        user: {
          username: 'fakeUserName',
          token: 'fakeUserToken',
          authSource: 'auth',
        },
        flash: jest.fn(),
      }
      // When
      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        'pages/order/monitoring-conditions/order-type-description/cvl-licence-found',
        {
          cvlLicenceApprovalDateTime: '1st January 2026 at 4:40pm',
        },
      )
    })

    it('Should not render the page when there is no approval time', async () => {
      req = {
        // @ts-expect-error stubbing session
        session: {},
        query: {},
        params: {
          orderId: mockId,
        },
        order: getMockOrder({ id: mockId }),
        user: {
          username: 'fakeUserName',
          token: 'fakeUserToken',
          authSource: 'auth',
        },
        flash: jest.fn(),
      }
      // When
      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        'pages/order/monitoring-conditions/order-type-description/cvl-licence-found',
        {
          cvlLicenceApprovalDateTime: null,
        },
      )
    })
  })
})
