import { FliptClient } from '@flipt-io/flipt-client-js'
import logger from '../../logger'

export type FliptConfig = {
  url: string
  namespace: string
  updateInterval: number
}

type VariantMessage = {
  message: string
}

export default class FeatureFlagService {
  private clientPromise?: Promise<FliptClient>

  constructor(private readonly config: FliptConfig) {}

  private getClient(): Promise<FliptClient> {
    if (!this.clientPromise) {
      this.clientPromise = FliptClient.init({
        url: this.config.url,
        namespace: this.config.namespace,
        updateInterval: this.config.updateInterval,
      }).catch(error => {
        // Allow a later call to retry initialisation
        this.clientPromise = undefined
        throw error
      })
    }
    return this.clientPromise
  }

  /**
   * Evaluates a boolean flag. If Flipt is unavailable, returns `defaultValue`.
   */
  async isEnabled(
    flagKey: string,
    entityId: string,
    context: Record<string, string> = {},
    defaultValue: boolean = true,
  ): Promise<boolean> {
    try {
      const client = await this.getClient()
      return client.evaluateBoolean({ flagKey, entityId, context }).enabled
    } catch (error) {
      logger.error(error, `Failed to evaluate feature flag "${flagKey}", using default ${defaultValue}`)
      return defaultValue
    }
  }

  /**
   * Evaluates a variant flag and returns the variant key. If Flipt is unavailable
   * or no variant matches, returns `defaultValue`.
   */
  async getVariantMessage(
    flagKey: string,
    entityId: string,
    context: Record<string, string> = {},
    defaultValue: string = '',
  ): Promise<string> {
    try {
      const client = await this.getClient()
      const result = client.evaluateVariant({ flagKey, entityId, context })
      if (result.reason === 'FLAG_DISABLED_EVALUATION_REASON') {
        return defaultValue
      }
      const attachment: VariantMessage = JSON.parse(result.variantAttachment)
      return attachment.message
    } catch (error) {
      logger.error(error, `Failed to evaluate variant flag "${flagKey}", using default "${defaultValue}"`)
      return defaultValue
    }
  }

  async close(): Promise<void> {
    if (!this.clientPromise) return
    try {
      const client = await this.clientPromise
      client.close()
    } catch {
      // client never initialised, nothing to close
    }
    this.clientPromise = undefined
  }
}
