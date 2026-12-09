import { v4 as uuidv4 } from 'uuid'
import Page from '../../../pages/page'
import IndexPage from '../../../pages/index'
import OrderSummaryPage from '../../../pages/order/summary'
import fillInNewOrderWith from '../../../utils/scenario-flows/fill-in-new-order'
import { createFakeAddress, createFakeAdultDeviceWearer, createFakeInterestedParties } from '../../../mockApis/faker'
import { stubAttachments } from '../../utils'
import SearchPage from '../../../pages/search'
import ServiceRequestTypePage from '../../../e2e/order/variation/service-request-type/serviceRequestTypePage'
import VariationSubmitSuccessPage from '../../../pages/order/variation-submit-success'
import ReceiptPage from '../../../pages/order/receipt'
import IsAddressChangePage from '../../../e2e/order/edit-order/is-address-change/isAddressChangePage'
import NotifyingOrganisationPage from '../../../e2e/order/interested-parties/notifying-organisation/notifyingOrganisationPage'

context('Service-Request-Types', () => {
  const testFlags = {
    SERVICE_REQUEST_TYPE_ENABLED: true,
  }
  const currentDate = new Date()
  const deviceWearerDetails = {
    ...createFakeAdultDeviceWearer(),
    disabilities: 'The device wearer does not have any of the disabilities or health conditions listed',
    otherDisability: null,
    interpreterRequired: false,
    language: '',
    hasFixedAddress: 'Yes',
  }

  const primaryAddressDetails = {
    ...createFakeAddress(),
    hasAnotherAddress: 'No',
  }

  const installationAndRisk = {
    offence: 'Sexual offences',
    possibleRisk: 'Sex offender',
    riskCategory: 'Children under the age of 18 are living at the property',
    riskDetails: 'No risk',
  }

  const trail = {
    startDate: new Date(currentDate.getFullYear(), 11, 1),
    endDate: new Date(currentDate.getFullYear() + 1, 11, 1, 23, 59, 0),
  }

  const hmppsDocumentId: string = uuidv4()
  const fmsCaseId: string = uuidv4()
  const files = {
    licence: {
      contents: 'cypress/fixtures/test.pdf',
      fileName: 'test.pdf',
    },
  }
  const interestedParties = createFakeInterestedParties('Prison', 'Probation', 'Bedford Prison', 'Wales')
  const pdu = { unit: 'Dyfed Powys' }

  const monitoringOrderTypeDescription = {
    sentenceType: 'Standard Determinate Sentence',
    hdc: 'Yes',
    pilot: 'GPS acquisitive crime (EMAC)',
    typeOfAcquistiveCrime: 'Aggravated Burglary',
    policeForceArea: 'Kent',
    prarr: 'Yes',
    monitoringCondition: ['Trail monitoring'],
  }

  const variationDetails = {
    variationDate: new Date(new Date(Date.now() + 1000 * 60 * 60 * 24 * 20).setHours(0, 0, 0, 0)), // 20 days
    variationDetails: 'Change to address',
  }

  const fillInNewOrder = (option: string, type: string, variation = variationDetails) => {
    const indexPage = Page.verifyOnPage(IndexPage)
    indexPage.searchNav.click()
    const searchPage = Page.verifyOnPage(SearchPage)
    searchPage.searchBox.type('Should not exist')
    searchPage.searchButton.click()
    searchPage.variationFormButton.click()

    const isAddressChange = option === 'Address Change'
    const isAddressChangePage = Page.verifyOnPage(IsAddressChangePage)
    isAddressChangePage.form.fillInWith(isAddressChange ? 'Yes' : 'No')
    isAddressChangePage.form.saveAndContinueButton.click()
    if (!isAddressChange) {
      const page = Page.verifyOnPage(ServiceRequestTypePage)
      page.form.fillInWith(option)
      page.form.continueButton.click()
    }

    const notifyingOrganisationPage = Page.verifyOnPage(NotifyingOrganisationPage)
    notifyingOrganisationPage.form.fillInWith(interestedParties)
    notifyingOrganisationPage.form.continueButton.click()

    const orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.fillInVariationsDetails({ variationDetails: variation })

    fillInNewOrderWith({
      deviceWearerDetails,
      responsibleAdultDetails: undefined,
      primaryAddressDetails,
      secondaryAddressDetails: undefined,
      interestedParties,
      installationAndRisk,
      monitoringOrderTypeDescription,
      installationAddressDetails: undefined,
      trailMonitoringDetails: trail,
      enforcementZoneDetails: undefined,
      alcoholMonitoringDetails: undefined,
      curfewReleaseDetails: undefined,
      curfewConditionDetails: undefined,
      curfewTimetable: undefined,
      attendanceMonitoringDetails: undefined,
      files,
      probationDeliveryUnit: pdu,
      installationLocation: undefined,
      installationAppointment: undefined,
      newDeviceWearerFlow: true,
      restrictionZoneDetails: undefined,
      fillInResponsibleOrganisationDetails: false,
      isPastDatedProbationVariation:
        option === 'I need to change something else in the form' && trail.startDate.getTime() < Date.now(),
      newDocumentPageRequired: true,
    })

    orderSummaryPage.submitOrderButton.click()
    const variationSubmitSuccessPage = Page.verifyOnPage(VariationSubmitSuccessPage)
    variationSubmitSuccessPage.receiptButton().click()
    const receiptPage = Page.verifyOnPage(ReceiptPage)
    receiptPage.orderStatusSection.shouldHaveItems([{ key: 'Type', value: type }])
  }
  beforeEach(() => {
    cy.task('setFeatureFlags', testFlags)
    cy.task('resetDB')
    cy.task('reset')

    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PRISON_USER', 'ROLE_PRISON'],
    })

    cy.task('stubFMSUpdateDeviceWearer', {
      httpStatus: 200,
      response: { result: [{ id: fmsCaseId, message: '' }] },
    })

    cy.task('stubFMSUpdateMonitoringOrder', {
      httpStatus: 200,
      response: { result: [{ id: uuidv4(), message: '' }] },
    })

    stubAttachments(files, fmsCaseId, hmppsDocumentId, true)

    cy.signIn()
  })

  afterEach(() => {
    cy.task('resetFeatureFlags')
  })

  it('Should able to create new REINSTALL_AT_DIFFERENT_ADDRESS', () => {
    fillInNewOrder(
      'The device wearer needs to remain at a second or third address during curfew hours.',
      'Changes submitted',
    )
  })

  it('Should able to create new REINSTALL_DEVICE', () => {
    fillInNewOrder('Address Change', 'Changes submitted')
  })

  it('Should able to create new END_MONITORING', () => {
    fillInNewOrder(
      "The device wearer's circumstances have changed and all monitoring needs to end.",
      'Monitoring ended',
    )
  })

  it('Should able to make REVOCATION change', () => {
    fillInNewOrder('The device wearer has been recalled to prison.', 'Monitoring ended')
  })

  it('Should able to create new VARIATION', () => {
    const fullVariationDetails = {
      variationType: 'The curfew hours',
      variationDate: new Date(new Date(Date.now() + 1000 * 60 * 60 * 24 * 20).setHours(0, 0, 0, 0)), // 20 days
      variationDetails: 'Change to address',
    }
    fillInNewOrder('I need to change something else in the form', 'Changes submitted', fullVariationDetails)
  })
})
