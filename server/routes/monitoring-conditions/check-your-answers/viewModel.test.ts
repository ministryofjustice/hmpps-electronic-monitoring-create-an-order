import {
  createCurfewConditions,
  createCurfewReleaseDateConditions,
  createEnforcementZoneCondition,
  createInterestedParties,
  createMonitoringConditions,
  getMockOrder,
} from '../../../../test/mocks/mockOrder'
import { EnforcementZone } from '../../../models/EnforcementZone'
import EnforcementZoneTypes from '../../../models/EnforcementZoneTypes'
import getEnglishContent from '../../../i18n/en'
import createViewModel from './viewModel'

describe('monitoringConditionsCheckAnswers', () => {
  const content = getEnglishContent('DDV6')

  describe('curfewReleaseDate answers', () => {
    it('does not show the saved release day times when the order is not eligible for curfew day of release', () => {
      const order = getMockOrder({
        monitoringConditions: createMonitoringConditions({ curfew: true, startDate: '2020-01-01T00:00:00.000Z' }),
        interestedParties: createInterestedParties({ notifyingOrganisation: 'PRISON' }),
        curfewConditions: createCurfewConditions({ startDate: '2020-01-01T00:00:00.000Z' }),
        curfewReleaseDateConditions: createCurfewReleaseDateConditions({
          startTime: '19:00:00',
          endTime: '07:00:00',
        }),
      })

      const viewModel = createViewModel(order, content, false)

      expect(viewModel.curfewReleaseDate).toEqual([])
    })

    it('still shows the saved release day times when the order is eligible for curfew day of release', () => {
      const order = getMockOrder({
        monitoringConditions: createMonitoringConditions({ curfew: true }),
        interestedParties: createInterestedParties({ notifyingOrganisation: 'PRISON' }),
        curfewConditions: createCurfewConditions({ startDate: '2020-01-01T00:00:00.000Z' }),
        curfewReleaseDateConditions: createCurfewReleaseDateConditions({
          startTime: '19:00:00',
          endTime: '07:00:00',
        }),
      })

      const viewModel = createViewModel(order, content, false)

      expect(viewModel.curfewReleaseDate).toHaveLength(2)
    })
  })

  describe('offenceType answers', () => {
    it('displays the corrected "Theft of a Motor Vehicle" wording when the legacy stored value is selected', () => {
      const order = getMockOrder({
        monitoringConditions: createMonitoringConditions({
          offenceType: 'Theft from a Motor Vehicle (excl. aggravated vehicle taking) - Triable either way (MOT)',
        }),
      })

      const viewModel = createViewModel(order, content, false)

      const offenceTypeAnswer = viewModel.monitoringConditions.find(
        answer => answer.key.text === content.pages.monitoringConditions.questions.offenceType.text,
      )

      expect(offenceTypeAnswer?.value.text).toEqual(
        'Theft of a Motor Vehicle (excl. aggravated vehicle taking) - Triable either way (MOT)',
      )
    })

    it('displays other offence types unchanged', () => {
      const order = getMockOrder({
        monitoringConditions: createMonitoringConditions({
          offenceType: 'Robbery',
        }),
      })

      const viewModel = createViewModel(order, content, false)

      const offenceTypeAnswer = viewModel.monitoringConditions.find(
        answer => answer.key.text === content.pages.monitoringConditions.questions.offenceType.text,
      )

      expect(offenceTypeAnswer?.value.text).toEqual('Robbery')
    })
  })
  describe('exclusion zone file answers', () => {
    const fileQuestion = content.pages.exclusionZone.questions.file.text
    const zone = (overrides: Partial<EnforcementZone> = {}): EnforcementZone =>
      createEnforcementZoneCondition({
        zoneType: EnforcementZoneTypes.EXCLUSION,
        zoneId: 1,
        fileName: 'map.pdf',
        ...overrides,
      })
    const findFileAnswer = (zones: EnforcementZone[], index = 0) => {
      const order = getMockOrder({ id: 'order-1', enforcementZoneConditions: zones })
      return createViewModel(order, content, false).exclusionZone[index].item.find(a => a.key.text === fileQuestion)
    }

    it('links CVL files to the download route as html', () => {
      const answer = findFileAnswer([zone({ fileSource: 'CVL' })])

      expect(answer?.value.html).toEqual(
        '<a href="/order/order-1/attachments/download/1/map.pdf">Download attachment</a>',
      )
    })

    it('shows the plain file name for non-CVL files', () => {
      const answer = findFileAnswer([zone({ fileSource: null })])

      expect(answer?.value.text).toEqual('map.pdf')
      expect(answer?.value.html).toBeUndefined()
    })

    it('shows "No file selected" when there is no file', () => {
      const answer = findFileAnswer([zone({ fileName: null, fileSource: 'CVL' })])

      expect(answer?.value.text).toEqual('No file selected')
    })

    it('only links the zones that came from CVL', () => {
      const zones = [zone({ zoneId: 1, fileSource: 'CVL' }), zone({ zoneId: 2, fileName: 'own.pdf' })]

      expect(findFileAnswer(zones, 0)?.value.html).toContain('/download/1/map.pdf')
      expect(findFileAnswer(zones, 1)?.value.html).toBeUndefined()
      expect(findFileAnswer(zones, 1)?.value.text).toEqual('own.pdf')
    })

    it('does not render other answers as html', () => {
      const order = getMockOrder({
        id: 'order-1',
        enforcementZoneConditions: [zone({ fileSource: 'CVL', description: '<b>desc</b>' })],
      })
      const answers = createViewModel(order, content, false).exclusionZone[0].item
      const description = answers.find(a => a.key.text === content.pages.exclusionZone.questions.description.text)

      expect(description?.value.html).toBeUndefined()
    })
  })
})
