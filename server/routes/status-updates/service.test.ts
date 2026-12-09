import RestClient from '../../data/restClient'
import StatusUpdateService from './service'

jest.mock('../../data/restClient')

const statusUpdate = {
  id: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b6a',
  orderId: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b6e',
  orderVersionId: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b6b',
  orderVersionType: 'REQUEST',
  status: 'REJECTED',
  datetimeOfStatusChange: '2026-01-01T12:00:00Z',
  statusUpdatedBy: null,
  reasons: [{ section: 'Monitoring conditions', details: null }],
}

describe('StatusUpdateService', () => {
  let get: jest.Mock
  let service: StatusUpdateService

  beforeEach(() => {
    get = jest.fn()
    service = new StatusUpdateService({ get } as unknown as RestClient)
  })

  it('fetches and parses status updates', async () => {
    get.mockResolvedValue([statusUpdate])

    const result = await service.getStatusUpdates({ orderId: statusUpdate.orderId, accessToken: 'token' })

    expect(get).toHaveBeenCalledWith({ path: `/api/orders/${statusUpdate.orderId}/status-updates`, token: 'token' })
    expect(result).toEqual([statusUpdate])
  })

  it('preserves the full history when it includes a cease order version', async () => {
    const ceaseUpdate = {
      ...statusUpdate,
      id: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b6c',
      orderVersionId: 'c4b8f4b9-7c64-4ef0-bc8e-bd0a7a6a8b6d',
      orderVersionType: 'CEASE',
      status: 'VERSION_CREATED',
      reasons: [],
    }
    const history = [statusUpdate, ceaseUpdate]
    get.mockResolvedValue(history)

    await expect(service.getStatusUpdates({ orderId: statusUpdate.orderId, accessToken: 'token' })).resolves.toEqual(
      history,
    )
  })

  it('propagates a request failure', async () => {
    const error = new Error('boom')
    get.mockRejectedValue(error)

    await expect(service.getStatusUpdates({ orderId: statusUpdate.orderId, accessToken: 'token' })).rejects.toBe(error)
  })

  it('returns no status updates when the API does not provide the status history endpoint', async () => {
    get.mockRejectedValue(Object.assign(new Error('Not Found'), { status: 404 }))

    await expect(service.getStatusUpdates({ orderId: statusUpdate.orderId, accessToken: 'token' })).resolves.toEqual([])
  })

  it('rejects an invalid response', async () => {
    get.mockResolvedValue([{ id: 'nope' }])

    await expect(service.getStatusUpdates({ orderId: statusUpdate.orderId, accessToken: 'token' })).rejects.toThrow()
  })
})
