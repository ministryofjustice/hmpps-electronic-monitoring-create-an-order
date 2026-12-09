import { FliptClient } from '@flipt-io/flipt-client-js'
import FeatureFlagService from './featureFlagService'

jest.mock('@flipt-io/flipt-client-js', () => ({ FliptClient: { init: jest.fn() } }))
jest.mock('../../logger')

describe('FeatureFlagService', () => {
  const config = { url: 'http://flipt', namespace: 'ns', updateInterval: 120 }
  const init = FliptClient.init as jest.Mock
  const evaluateBoolean = jest.fn()
  const evaluateVariant = jest.fn()
  const close = jest.fn()

  beforeEach(() => {
    jest.resetAllMocks()
    init.mockResolvedValue({ evaluateBoolean, evaluateVariant, close })
  })

  it('returns the evaluated flag value', async () => {
    evaluateBoolean.mockReturnValue({ enabled: false })
    const service = new FeatureFlagService(config)

    await expect(service.isEnabled('submission-enabled', 'user-1')).resolves.toBe(false)
    expect(init).toHaveBeenCalledWith(config)
    expect(evaluateBoolean).toHaveBeenCalledWith({ flagKey: 'submission-enabled', entityId: 'user-1', context: {} })
  })

  it('initialises the client only once', async () => {
    evaluateBoolean.mockReturnValue({ enabled: true })
    const service = new FeatureFlagService(config)

    await service.isEnabled('a', 'u')
    await service.isEnabled('b', 'u')
    expect(init).toHaveBeenCalledTimes(1)
  })

  it('returns the default when Flipt is unavailable and retries init next time', async () => {
    init.mockRejectedValueOnce(new Error('down'))
    evaluateBoolean.mockReturnValue({ enabled: false })
    const service = new FeatureFlagService(config)

    await expect(service.isEnabled('a', 'u')).resolves.toBe(true)
    await expect(service.isEnabled('a', 'u')).resolves.toBe(false)
  })

  describe('getVariant', () => {
    it('returns the variant key', async () => {
      evaluateVariant.mockReturnValue({
        variantKey: 'Down for maintenance',
        variantAttachment: '{"message":"testMessage"}',
      })
      const service = new FeatureFlagService(config)

      await expect(service.getVariantMessage('msg', 'user-1')).resolves.toBe('testMessage')
      expect(evaluateVariant).toHaveBeenCalledWith({ flagKey: 'msg', entityId: 'user-1', context: {} })
    })

    it('returns the default when no variant matches', async () => {
      evaluateVariant.mockReturnValue({ variantKey: '' })
      const service = new FeatureFlagService(config)

      await expect(service.getVariantMessage('msg', 'u', {}, 'fallback')).resolves.toBe('fallback')
    })

    it('returns the default when Flipt is unavailable', async () => {
      init.mockRejectedValueOnce(new Error('down'))
      const service = new FeatureFlagService(config)

      await expect(service.getVariantMessage('msg', 'u', {}, 'fallback')).resolves.toBe('fallback')
    })
  })

  it('closes the client', async () => {
    const service = new FeatureFlagService(config)
    await service.isEnabled('a', 'u')
    await service.close()
    expect(close).toHaveBeenCalled()
  })
})
