import { v4 as uuidv4 } from 'uuid'
import Page from '../../../pages/page'
import NoFixedAbodePage from '../../../pages/order/contact-information/no-fixed-abode'
import FindAddressPage from '../postcode-lookup/find-address/findAddressPage'
import OrderSummaryPage from '../../../pages/order/summary'
import DeviceWearerCheckYourAnswersPage from '../../../pages/order/about-the-device-wearer/check-your-answers'

const mockOrderId = uuidv4()
const apiPath = '/device-wearer/no-fixed-abode'

context('Contact information', () => {
  context('No fixed abode', () => {
    context('Submitting a valid "yes" response', () => {
      beforeEach(() => {
        cy.task('reset')
        cy.task('stubSignIn', { name: 'john smith', roles: ['ROLE_EM_CEMO__CREATE_ORDER'] })

        cy.task('stubCemoGetOrder', { httpStatus: 200, id: mockOrderId, status: 'IN_PROGRESS' })
        cy.task('stubCemoSubmitOrder', {
          httpStatus: 200,
          id: mockOrderId,
          subPath: apiPath,
          response: {
            nomisId: null,
            pncId: null,
            deliusId: null,
            prisonNumber: null,
            homeOfficeReferenceNumber: null,
            complianceAndEnforcementPersonReference: null,
            courtCaseReferenceNumber: null,
            firstName: null,
            lastName: null,
            alias: null,
            adultAtTimeOfInstallation: null,
            sex: null,
            gender: null,
            dateOfBirth: null,
            disabilities: null,
            noFixedAbode: false,
            interpreterRequired: null,
          },
        })

        cy.task('stubCemoGetVersion', {
          httpStatus: 200,
          id: mockOrderId,
          versionId: mockOrderId,
          order: { id: mockOrderId, versionId: mockOrderId, status: 'SUBMITTED', type: 'REQUEST' },
        })

        cy.task('stubCemoGetVersions', { httpStatus: 200, versions: [], orderId: mockOrderId })
        cy.signIn()
      })

      it('should submit a correctly formatted no fixed abode submission', () => {
        const page = Page.visit(NoFixedAbodePage, { orderId: mockOrderId })

        const validFormData = {
          hasFixedAddress: 'No',
        }

        page.form.fillInWith(validFormData)
        page.form.saveAndContinueButton.click()

        cy.task('stubCemoVerifyRequestReceived', {
          uri: `/orders/${mockOrderId}${apiPath}`,
          body: {
            noFixedAbode: true,
          },
        }).should('be.true')
      })

      it('should continue to collect address details', () => {
        const page = Page.visit(NoFixedAbodePage, { orderId: mockOrderId })

        const validFormData = {
          hasFixedAddress: 'Yes',
        }

        page.form.fillInWith(validFormData)
        page.form.saveAndContinueButton.click()

        Page.verifyOnPage(FindAddressPage)
      })

      it('should return to the summary page', () => {
        const page = Page.visit(NoFixedAbodePage, { orderId: mockOrderId })

        const validFormData = {
          hasFixedAddress: 'Yes',
        }

        page.form.fillInWith(validFormData)
        page.form.saveAsDraftButton.click()

        Page.verifyOnPage(OrderSummaryPage)
      })
    })

    context('Submitting a valid "no" response', () => {
      beforeEach(() => {
        cy.task('reset')
        cy.task('stubSignIn', { name: 'john smith', roles: ['ROLE_EM_CEMO__CREATE_ORDER'] })

        cy.task('stubCemoGetOrder', { httpStatus: 200, id: mockOrderId, status: 'IN_PROGRESS' })
        cy.task('stubCemoSubmitOrder', {
          httpStatus: 200,
          id: mockOrderId,
          subPath: apiPath,
          response: {
            nomisId: null,
            pncId: null,
            deliusId: null,
            prisonNumber: null,
            homeOfficeReferenceNumber: null,
            complianceAndEnforcementPersonReference: null,
            courtCaseReferenceNumber: null,
            firstName: null,
            lastName: null,
            alias: null,
            adultAtTimeOfInstallation: null,
            sex: null,
            gender: null,
            dateOfBirth: null,
            disabilities: null,
            noFixedAbode: true,
            interpreterRequired: null,
          },
        })
        cy.task('stubCemoGetVersions', { httpStatus: 200, versions: [], orderId: mockOrderId })
        cy.signIn()
      })

      it('should continue to cya page', () => {
        const page = Page.visit(NoFixedAbodePage, { orderId: mockOrderId })

        const validFormData = {
          hasFixedAddress: 'No',
        }

        page.form.fillInWith(validFormData)
        page.form.saveAndContinueButton.click()

        Page.verifyOnPage(DeviceWearerCheckYourAnswersPage, 'Check your answers')
      })

      it('should return to the summary page', () => {
        const page = Page.visit(NoFixedAbodePage, { orderId: mockOrderId })

        const validFormData = {
          hasFixedAddress: 'No',
        }

        page.form.fillInWith(validFormData)
        page.form.saveAsDraftButton.click()

        Page.verifyOnPage(OrderSummaryPage)
      })
    })
  })
})
