import StatusUpdateService from '../status-updates/service'
import ReturnReasonsController from './controller'
import { getMockOrder } from '../../../test/mocks/mockOrder'
import { createMockRequest, createMockResponse } from '../../../test/mocks/mockExpress'

const statusUpdateService = {
  getStatusUpdates: jest.fn().mockResolvedValue([]),
} as unknown as StatusUpdateService

describe('ReturnReasonsController', () => {
  it('renders return reasons for the current order', async () => {
    const controller = new ReturnReasonsController(statusUpdateService)
    const order = getMockOrder()
    const req = createMockRequest({ order })
    const res = createMockResponse(order)

    await controller.view(req, res, jest.fn())

    expect(res.render).toHaveBeenCalledWith(
      'pages/order/return-reasons',
      expect.objectContaining({ pageTitle: 'EMS gave these reasons for returning this form' }),
    )
  })

  it('renders return reasons for given version', async () => {
    const service = {
      getStatusUpdates: jest.fn().mockResolvedValue([
        {
          id: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b6a',
          orderId: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b6e',
          orderVersionId: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b00',
          orderVersionType: 'REQUEST',
          status: 'REJECTED',
          datetimeOfStatusChange: '2026-01-01T12:00:00Z',
          reasons: [{ section: 'Mock Section0', details: 'Mock reason0' }],
        },
        {
          id: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b6a',
          orderId: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b6e',
          orderVersionId: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b01',
          orderVersionType: 'REQUEST',
          status: 'REJECTED',
          datetimeOfStatusChange: '2026-01-01T12:00:00Z',
          reasons: [{ section: 'Mock Section1', details: 'Mock reason1' }],
        },
      ]),
    } as unknown as StatusUpdateService
    const controller = new ReturnReasonsController(service)
    const order = getMockOrder()
    const req = createMockRequest({ order, params: { versionId: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b01' } })
    const res = createMockResponse(order)

    await controller.view(req, res, jest.fn())

    expect(res.render).toHaveBeenCalledWith(
      'pages/order/return-reasons',
      expect.objectContaining({
        pageTitle: 'EMS gave these reasons for returning this form',
        sections: [{ heading: 'Mock Section1', details: ['Mock reason1'] }],
      }),
    )
  })

  it('returns to the order summary', async () => {
    const controller = new ReturnReasonsController(statusUpdateService)
    const order = getMockOrder()
    const req = createMockRequest({ order, body: { action: 'returnToSummary' } })
    const res = createMockResponse(order)
    res.locals.orderSummaryUri = `/order/${order.id}/summary`

    await controller.update(req, res, jest.fn())

    expect(res.redirect).toHaveBeenCalledWith(res.locals.orderSummaryUri)
  })
})
