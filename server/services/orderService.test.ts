import { v4 as uuidv4 } from 'uuid'
import { getMockOrder } from '../../test/mocks/mockOrder'
import RestClient from '../data/restClient'
import { SanitisedError } from '../sanitisedError'
import OrderService from './orderService'
import { VersionInformation } from '../models/VersionInformation'
import mockApiOrder from '../../integration_tests/utils/data/ApiOrder'
import { isAcceptedOrderForChange } from '../utils/orderVersionEligibility'

jest.mock('../data/restClient')

const mockId = uuidv4()

const mockApiResponse = { ...mockApiOrder(), id: mockId, versionId: mockId }

const mockNewOrder = getMockOrder({ id: mockId, versionId: mockId })

const mock404Error: SanitisedError = {
  message: 'Not Found',
  name: 'NotFoundError',
  stack: '',
  status: 404,
}

describe('Order Service', () => {
  let mockRestClient: jest.Mocked<RestClient>

  beforeEach(() => {
    mockRestClient = new RestClient('cemoApi', {
      url: '',
      timeout: { response: 0, deadline: 0 },
      agent: { timeout: 0 },
    }) as jest.Mocked<RestClient>
  })

  describe('createOrder', () => {
    it('should post a create order request to the api', async () => {
      mockRestClient.post.mockResolvedValue(mockApiResponse)

      const orderService = new OrderService(mockRestClient)
      const order = await orderService.createOrder({ accessToken: '', data: { type: 'REQUEST' } })

      expect(mockRestClient.post).toHaveBeenCalledWith({
        path: '/api/orders',
        token: '',
        data: {
          type: 'REQUEST',
        },
      })
      expect(order).toEqual(mockNewOrder)
    })

    it('should post a create variation request to the api', async () => {
      mockRestClient.post.mockResolvedValue(mockApiResponse)

      const orderService = new OrderService(mockRestClient)
      const order = await orderService.createOrder({ accessToken: '', data: { type: 'VARIATION' } })

      expect(mockRestClient.post).toHaveBeenCalledWith({
        path: '/api/orders',
        token: '',
        data: {
          type: 'VARIATION',
        },
      })
      expect(order).toEqual(mockNewOrder)
    })

    it('should throw an error if the api returns an invalid object', async () => {
      expect.assertions(1)

      mockRestClient.get.mockResolvedValue({
        ...mockNewOrder,
        status: 'INVALID_STATUS',
      })

      try {
        const orderService = new OrderService(mockRestClient)
        await orderService.createOrder({ accessToken: '', data: { type: 'REQUEST' } })
      } catch (e) {
        expect((e as Error).name).toEqual('ZodError')
      }
    })

    it('should propagate errors from the api', async () => {
      mockRestClient.post.mockRejectedValue(mock404Error)

      try {
        const orderService = new OrderService(mockRestClient)
        await orderService.createOrder({ accessToken: '', data: { type: 'REQUEST' } })
      } catch (e) {
        expect((e as SanitisedError).status).toEqual(404)
        expect((e as SanitisedError).message).toEqual('Not Found')
      }
    })
  })

  describe('getOrder', () => {
    it('should get the order from the api and return a valid order object', async () => {
      mockRestClient.get.mockResolvedValue(mockApiResponse)

      const orderService = new OrderService(mockRestClient)
      const order = await orderService.getOrder({ accessToken: 'token', orderId: '123456789' })

      expect(mockRestClient.get).toHaveBeenCalledWith({
        path: '/api/orders/123456789',
        token: 'token',
      })
      expect(mockRestClient.get).toHaveBeenCalledTimes(1)
      expect(order).toEqual(mockNewOrder)
    })

    it('retains embedded status observations needed for amendment eligibility', async () => {
      const statusUpdates = [
        {
          id: uuidv4(),
          versionId: mockId,
          status: 'ACCEPTED',
          datetimeOfStatusChange: '2026-01-01T12:00:00Z',
          statusUpdateReasons: [],
        },
      ]
      mockRestClient.get.mockResolvedValue({ ...mockApiResponse, status: 'SUBMITTED', canAmend: true, statusUpdates })

      const order = await new OrderService(mockRestClient).getOrder({ accessToken: 'token', orderId: mockId })

      expect(order.statusUpdates).toEqual(statusUpdates)
      expect(isAcceptedOrderForChange(order)).toBe(true)
    })

    it.each(['REQUEST', 'AMEND_ORIGINAL_REQUEST', 'VARIATION', 'REINSTALL_DEVICE'] as const)(
      'should resolve a legacy rejection from the nearest preceding %s version',
      async sourceType => {
        const legacyOrder = { ...mockApiResponse, type: 'REJECTED', status: 'REJECTED', canAmend: true }
        const version = (versionNumber: number, type: VersionInformation['type']): VersionInformation => ({
          orderId: mockId,
          versionId: versionNumber === 3 ? mockId : uuidv4(),
          versionNumber,
          type,
          status: 'SUBMITTED',
        })
        mockRestClient.get
          .mockResolvedValueOnce(legacyOrder)
          .mockResolvedValueOnce([
            version(0, 'REQUEST'),
            version(4, 'REQUEST'),
            version(2, 'REJECTED'),
            version(3, 'REJECTED'),
            version(1, sourceType),
          ])

        const orderService = new OrderService(mockRestClient)
        const order = await orderService.getOrder({ accessToken: 'token', orderId: mockId })

        expect(order.type).toBe('REJECTED')
        expect(order.amendmentSourceType).toBe(sourceType)
        expect(mockRestClient.get).toHaveBeenLastCalledWith({
          path: `/api/orders/${mockId}/versions`,
          token: 'token',
        })
      },
    )

    it.each(['unavailable', 'empty'] as const)(
      'should keep the order viewable without guessing the source type when legacy history is %s',
      async history => {
        const legacyOrder = { ...mockApiResponse, type: 'REJECTED', status: 'REJECTED', canAmend: true }
        mockRestClient.get.mockResolvedValueOnce(legacyOrder)
        if (history === 'unavailable') mockRestClient.get.mockRejectedValueOnce(mock404Error)
        else mockRestClient.get.mockResolvedValueOnce([])

        const orderService = new OrderService(mockRestClient)

        const order = await orderService.getOrder({ accessToken: 'token', orderId: mockId })

        expect(order).toEqual(expect.objectContaining({ id: mockId, type: 'REJECTED', canAmend: true }))
        expect(order.amendmentSourceType).toBeUndefined()
      },
    )

    it('should throw an error if the api returns an invalid object', async () => {
      expect.assertions(1)

      mockRestClient.get.mockResolvedValue({
        ...mockNewOrder,
        status: 'INVALID_STATUS',
      })

      try {
        const orderService = new OrderService(mockRestClient)
        await orderService.getOrder({ accessToken: '', orderId: '123456789' })
      } catch (e) {
        expect((e as Error).name).toEqual('ZodError')
      }
    })

    it('should propagate errors from the api', async () => {
      mockRestClient.get.mockRejectedValue(mock404Error)

      try {
        const orderService = new OrderService(mockRestClient)
        await orderService.getOrder({ accessToken: '', orderId: '123456789' })
      } catch (e) {
        expect((e as SanitisedError).status).toEqual(404)
        expect((e as SanitisedError).message).toEqual('Not Found')
      }
    })
  })

  describe('amendOrder', () => {
    const mockAccessToken = 'ABC'
    const mockOrderId = '123456'

    it('should post without a body and parse the amendment response', async () => {
      const response = { order: mockApiResponse, outcome: 'ACCEPTED' }
      mockRestClient.post.mockResolvedValue(response)

      const orderService = new OrderService(mockRestClient)
      const amendment = await orderService.amendOrder({ accessToken: mockAccessToken, orderId: mockOrderId })

      expect(mockRestClient.post).toHaveBeenCalledWith({
        path: `/api/orders/${mockOrderId}/amend`,
        token: mockAccessToken,
      })
      expect(amendment).toEqual({ order: mockNewOrder, outcome: 'ACCEPTED' })
    })

    it('should propagate errors from the api', async () => {
      mockRestClient.post.mockRejectedValue(mock404Error)

      try {
        const orderService = new OrderService(mockRestClient)
        await orderService.amendOrder({
          accessToken: mockAccessToken,
          orderId: mockOrderId,
        })
      } catch (e) {
        expect((e as SanitisedError).status).toEqual(404)
        expect((e as SanitisedError).message).toEqual('Not Found')
      }
    })
  })

  describe('get versions', () => {
    const createVersionInformation = (override: Partial<VersionInformation> = {}): VersionInformation => {
      return {
        type: 'REQUEST',
        status: 'SUBMITTED',
        versionId: uuidv4(),
        versionNumber: 0,
        orderId: uuidv4(),
        submittedBy: 'John Doe',
        fmsResultDate: new Date().toISOString(),
        ...override,
      }
    }
    const mockAccessToken = 'ABC'
    const mockOrderId = '123456'

    it('should get versions from api', async () => {
      mockRestClient.get.mockResolvedValue([])
      const orderService = new OrderService(mockRestClient)

      await orderService.getVersionInformations({
        accessToken: mockAccessToken,
        orderId: mockOrderId,
      })

      expect(mockRestClient.get).toHaveBeenCalledWith({
        path: `/api/orders/${mockOrderId}/versions`,
        token: mockAccessToken,
      })
    })

    it('should return all versions', async () => {
      const versions = (['SUBMITTED', 'ERROR', 'IN_PROGRESS'] as const).map(status =>
        createVersionInformation({ status }),
      )
      mockRestClient.get.mockResolvedValue(versions)
      const orderService = new OrderService(mockRestClient)

      const results = await orderService.getVersionInformations({
        accessToken: mockAccessToken,
        orderId: mockOrderId,
      })

      expect(results.length).toBe(3)
      expect(results).toEqual([versions[0], versions[1], versions[2]])
    })
  })
})
