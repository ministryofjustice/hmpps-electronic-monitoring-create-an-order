import { v4 as uuidv4 } from 'uuid'
import Page from '../../../pages/page'
import CheckYourAnswers from '../../../pages/order/monitoring-conditions/check-your-answers'

const mockOrderId = uuidv4()

const zone = (overrides: Record<string, unknown>) => ({
  zoneType: 'EXCLUSION',
  name: 'Mock Zone Name',
  startDate: '2025-07-15T00:00:00Z',
  endDate: '2025-08-15T00:00:00Z',
  description: 'mock description',
  duration: 'mock duration',
  fileName: null,
  fileId: null,
  zoneId: 0,
  ...overrides,
})

context('Check your answers - CVL exclusion zone file', () => {
  const stubOrder = (enforcementZoneConditions: Array<Record<string, unknown>>) => {
    cy.task('stubCemoGetOrder', {
      httpStatus: 200,
      id: mockOrderId,
      status: 'IN_PROGRESS',
      order: {
        monitoringConditions: {
          orderType: 'CIVIL',
          conditionType: 'LICENSE_CONDITION_OF_A_CUSTODIAL_ORDER',
          sentenceType: 'STANDARD_DETERMINATE_SENTENCE',
          orderTypeDescription: '',
          curfew: null,
          exclusionZone: true,
          trail: null,
          mandatoryAttendance: null,
          alcohol: null,
          startDate: null,
          endDate: null,
          hdc: 'YES',
          pilot: 'GPS_ACQUISITIVE_CRIME_HOME_DETENTION_CURFEW',
          offenceType: 'Aggravated Burglary in a Dwelling',
          prarr: 'YES',
          policeArea: 'KENT',
          issp: 'NO',
        },
        enforcementZoneConditions,
        additionalDocuments: [],
        dataDictionaryVersion: 'DDV5',
      },
    })
  }

  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn', { name: 'john smith', roles: ['ROLE_EM_CEMO__CREATE_ORDER'] })
  })

  it('shows a download link for a CVL file and downloads it', () => {
    stubOrder([zone({ fileName: 'cvl-map.pdf', fileId: 'file-1', fileSource: 'CVL' })])
    cy.task('stubCemoGetEnforcementZoneFile', { orderId: mockOrderId, zoneId: 0 })
    cy.signIn()

    const page = Page.visit(CheckYourAnswers, { orderId: mockOrderId }, {}, 'Check your answers')

    page.exclusionZoneMonitoringSections().shouldHaveItem('Monitoring zone map (optional)', 'Download attachment')
    cy.contains('a', 'Download attachment')
      .should('have.attr', 'href', `/order/${mockOrderId}/attachments/download/0/cvl-map.pdf`)
      .then($link => {
        cy.request($link.attr('href') as string).then(response => {
          expect(response.status).to.eq(200)
          expect(response.headers['content-disposition']).to.contain('cvl-map.pdf')
          expect(response.body).to.eq('cvl map content')
        })
      })
  })

  it('shows a plain file name without a link for a file the user uploaded', () => {
    stubOrder([zone({ fileName: 'own-map.pdf', fileId: 'file-2', fileSource: null })])
    cy.signIn()

    const page = Page.visit(CheckYourAnswers, { orderId: mockOrderId }, {}, 'Check your answers')

    page.exclusionZoneMonitoringSections().shouldHaveItem('Monitoring zone map (optional)', 'own-map.pdf')
    cy.contains('a', 'own-map.pdf').should('not.exist')
  })
})
