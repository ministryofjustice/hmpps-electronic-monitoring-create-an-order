import { stubFor } from './wiremock'

type StubFeatureFlagsOptions = {
  namespace?: string
  booleanFlags?: Record<string, boolean>
  // Variant flags map a flag key to the variant key it should evaluate to
  variantFlags?: Record<string, string>
}

const DEFAULT_NAMESPACE = 'hmpps-electronic-monitoring-create-an-order'

const booleanFlag = (key: string, value: boolean) => ({
  key,
  name: key,
  description: '',
  enabled: true,
  type: 'BOOLEAN_FLAG_TYPE',
  rules: [],
  rollouts: [{ description: '', threshold: { percentage: 100, value } }],
})

const variantFlag = (key: string, attachment: string) => ({
  key,
  name: key,
  description: '',
  enabled: true,
  type: 'VARIANT_FLAG_TYPE',
  rules: [],
  rollouts: [],
  defaultVariant: { id: key, key, attachment },
})

/*
 * Stubs the Flipt evaluation snapshot endpoint used by the Flipt client SDK.
 * The app polls this snapshot, so changes can take up to FLIPT_UPDATE_INTERVAL_SECONDS to be picked up.
 */
const stubFeatureFlags = (options: StubFeatureFlagsOptions = {}) =>
  stubFor({
    request: {
      method: 'GET',
      urlPath: `/flipt/internal/v1/evaluation/snapshot/namespace/${DEFAULT_NAMESPACE}`,
    },
    response: {
      status: 200,
      headers: { 'Content-Type': 'application/json;charset=UTF-8', ETag: `"${Date.now()}"` },
      jsonBody: {
        namespace: { key: DEFAULT_NAMESPACE },
        flags: [
          ...Object.entries(options.booleanFlags ?? {}).map(([key, value]) => booleanFlag(key, value)),
          ...Object.entries(options.variantFlags ?? {}).map(([key, value]) => variantFlag(key, value)),
        ],
      },
    },
  })

export default {
  stubFeatureFlags,
}
