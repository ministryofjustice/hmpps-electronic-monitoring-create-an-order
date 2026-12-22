import { Response, Request, NextFunction } from 'express'
import { createMockRequest, createMockResponse } from '../../../../test/mocks/mockExpress'
import PrarrController from './controller'
import MonitoringConditionsStoreService from '../../monitoring-conditions/monitoringConditionsStoreService'
import InMemoryStore from '../../store/inMemoryStore'
import constructModel from './viewModel'
import paths from '../../../constants/paths'
import RestClient from '../../../data/restClient'
import MonitoringConditionsUpdateService from '../../monitoring-conditions/monitoringConditionsService'

jest.mock('../../monitoring-conditions/monitoringConditionsStoreService')
jest.mock('./viewModel')

describe('prarr controller', () => {
  let mockDataStore: InMemoryStore
  let mockStore: jest.Mocked<MonitoringConditionsStoreService>
  let controller: PrarrController
  let res: Response
  let req: Request
  let next: NextFunction
  const mockConstructModel = jest.mocked(constructModel)

  let mockRestClient: jest.Mocked<RestClient>
  let mockService: jest.Mocked<MonitoringConditionsUpdateService>

  beforeEach(() => {
    jest.restoreAllMocks()
    mockDataStore = new InMemoryStore()
    mockStore = new MonitoringConditionsStoreService(mockDataStore) as jest.Mocked<MonitoringConditionsStoreService>
    mockStore.getMonitoringConditions.mockResolvedValue({})
    mockRestClient = new RestClient('cemoApi', {
      url: '',
      timeout: { response: 0, deadline: 0 },
      agent: { timeout: 0 },
    }) as jest.Mocked<RestClient>
    mockService = new MonitoringConditionsUpdateService(
      mockRestClient,
    ) as jest.Mocked<MonitoringConditionsUpdateService>
    controller = new PrarrController(mockStore, mockService)

    mockConstructModel.mockReturnValue({ errorSummary: null, items: [] })
    mockService.updateMonitoringConditions = jest.fn()
    req = createMockRequest()
    req.flash = jest.fn()
    res = createMockResponse()
    next = jest.fn()
  })

  describe('view', () => {
    it('renders the correct view', async () => {
      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        'pages/order/monitoring-conditions/order-type-description/prarr',
        expect.anything(),
      )
    })

    it('render with the model', async () => {
      mockStore.getMonitoringConditions.mockResolvedValue({ prarr: 'YES' })
      mockConstructModel.mockReturnValueOnce({ errorSummary: null, items: [], prarr: { value: 'YES' } })

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(expect.anything(), {
        errorSummary: null,
        items: [],
        prarr: { value: 'YES' },
      })
    })
  })

  describe('update', () => {
    it('redirects to the next page', async () => {
      req.body = {
        action: 'continue',
        prarr: 'YES',
      }
      await controller.update(req, res, next)

      expect(res.redirect).toHaveBeenCalledWith(
        paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.MONITORING_TYPE.replace(':orderId', req.order!.id),
      )
    })
    it('validates', async () => {
      req.body = {
        action: 'continue',
      }
      await controller.update(req, res, next)

      expect(req.flash).toHaveBeenCalledWith('validationErrors', [
        { error: 'Select if the device wearer is being released on a P-RARR', field: 'prarr' },
      ])
    })
    it('updates store', async () => {
      req.body = {
        action: 'continue',
        prarr: 'YES',
      }
      await controller.update(req, res, next)

      expect(mockStore.updateField).toHaveBeenCalledWith(req.order!, 'prarr', 'YES')
    })
  })
})
