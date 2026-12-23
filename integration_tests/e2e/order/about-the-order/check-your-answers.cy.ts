import { v4 as uuidv4 } from 'uuid'
import Page from '../../../pages/page'
import AboutTheOrderCheckYourAnswersPage from '../../../pages/order/about-the-order/check-your-answers'
import OrderTasksPage from '../../../pages/order/summary'
import paths from '../../../../server/constants/paths'

const mockOrderId = uuidv4()

const mockOrder = {
  dataDictionaryVersion: 'DDV6',
  monitoringConditions: {
    startDate: null,
    endDate: null,
    orderType: 'POST_RELEASE',
    sentenceType: 'EPP',
    issp: 'YES',
    hdc: 'NO',
    prarr: 'UNKNOWN',
    pilot: 'GPS_ACQUISITIVE_CRIME_PAROLE',
    curfew: true,
    exclusionZone: true,
    trail: true,
    mandatoryAttendance: true,
    alcohol: true,
    offenceType: null,
    orderTypeDescription: null,
    conditionType: null,
  },
  interestedParties: {
    notifyingOrganisation: 'PRISON',
    notifyingOrganisationName: '',
    notifyingOrganisationEmail: '',
    responsibleOfficerName: '',
    responsibleOfficerPhoneNumber: '',
    responsibleOrganisation: 'PROBATION',
    responsibleOrganisationRegion: '',
    responsibleOrganisationEmail: '',
  },
}

context('About the order - check your answers', () => {
  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn', { name: 'john smith', roles: ['ROLE_EM_CEMO__CREATE_ORDER'] })
  })

  context('Application in progress', () => {
    beforeEach(() => {
      cy.task('stubCemoGetOrder', { httpStatus: 200, id: mockOrderId, status: 'IN_PROGRESS', order: mockOrder })
      cy.signIn()
    })

    it('shows the order answers', () => {
      const page = Page.visit(AboutTheOrderCheckYourAnswersPage, { orderId: mockOrderId }, {}, 'Check your answers')

      page.orderDetailsSection.shouldExist()
      page.orderDetailsSection.shouldHaveItem(
        'What pathfinder or programme is the device wearer part of?',
        'GPS acquisitive crime (EMAC)',
      )
      page.orderDetailsSection.shouldHaveItem(
        'Is the device wearer on the Intensive Supervision and Surveillance Programme (ISSP)?',
        'Yes',
      )
    })

    it('links change to the relevant question page', () => {
      const page = Page.visit(AboutTheOrderCheckYourAnswersPage, { orderId: mockOrderId }, {}, 'Check your answers')
      page
        .changeLinkByQuestion('Is the device wearer on the Intensive Supervision and Surveillance Programme (ISSP)?')
        .should(
          'have.attr',
          'href',
          paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.ISSP.replace(':orderId', mockOrderId),
        )
    })

    it('shows the continue and return buttons', () => {
      const page = Page.visit(AboutTheOrderCheckYourAnswersPage, { orderId: mockOrderId }, {}, 'Check your answers')

      page.continueButton().should('exist')
      page.returnButton().should('exist')
    })

    it('returns to the order summary', () => {
      const page = Page.visit(AboutTheOrderCheckYourAnswersPage, { orderId: mockOrderId }, {}, 'Check your answers')

      page.return()

      Page.verifyOnPage(OrderTasksPage)
    })
  })

  context('Application submitted', () => {
    const pageHeading = 'View answers'
    beforeEach(() => {
      cy.task('stubCemoGetOrder', { httpStatus: 200, id: mockOrderId, status: 'SUBMITTED', order: mockOrder })
      cy.signIn()
    })

    it('does not show change links', () => {
      const page = Page.visit(AboutTheOrderCheckYourAnswersPage, { orderId: mockOrderId }, {}, pageHeading)
      page.orderDetailsSection.shouldExist()
      cy.contains('.govuk-link', 'Change').should('not.exist')
    })
  })
})
