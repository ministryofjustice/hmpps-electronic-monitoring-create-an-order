import { v4 as uuidv4 } from 'uuid'
import Page from '../../../pages/page'
import IndexPage from '../../../pages/index'
import OrderSummaryPage from '../../../pages/order/summary'
import fillInNewOrderWith from '../../../utils/scenario-flows/fill-in-new-order'
import { createFakeAddress, createFakeAdultDeviceWearer, createFakeInterestedParties } from '../../../mockApis/faker'
import { stubAttachments } from '../../utils'
import SubmitSuccessPage from '../../../pages/order/submit-success'
import SearchPage from '../../../pages/search'
import ConfirmVariationPage from '../../../pages/order/variation/confirmVariation'
import ServiceRequestTypePage from '../../../e2e/order/variation/service-request-type/serviceRequestTypePage'
import DeviceWearerCheckYourAnswersPage from '../../../pages/order/about-the-device-wearer/check-your-answers'
import InstallationAndRiskCheckRiskPage from '../../../pages/order/installation-and-risk/check-risk'
import InstallationAndRiskCheckYourAnswersPage from '../../../pages/order/installation-and-risk/check-your-answers'
import AttachmentSummaryPage from '../../../pages/order/attachments/summary'
import VariationSubmitSuccessPage from '../../../pages/order/variation-submit-success'
import ReceiptPage from '../../../pages/order/receipt'
import IsAddressChangePage from '../../../e2e/order/edit-order/is-address-change/isAddressChangePage'
import createNewOrder from '../../../utils/scenario-flows/create-new-order.cy'
import NotifyingOrganisationPage from '../../../e2e/order/interested-parties/notifying-organisation/notifyingOrganisationPage'
import NewDocumentPage from '../../../pages/order/attachments/newDocument'
import UploadLicencePage from '../../../pages/order/attachments/uploadLicence'
import HavePhotoPage from '../../../pages/order/attachments/havePhoto'

context('Service-Request-Types', () => {
  let orderSummaryPage: OrderSummaryPage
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
    genderRiskDetails: '',
  }

  const trail = {
    startDate: new Date(new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).setHours(0, 0, 0, 0)),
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
  const probationDeliveryUnit = { unit: 'Wales' }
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

  const fillInNewOrder = () => {
    createNewOrder({
      notifyingOrganisation: interestedParties,
    })
    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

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
      probationDeliveryUnit,
      installationLocation: undefined,
      installationAppointment: undefined,
      newDeviceWearerFlow: true,
      restrictionZoneDetails: undefined,
    })

    orderSummaryPage.submitOrderButton.click()
    const submitSuccessPage = Page.verifyOnPage(SubmitSuccessPage)
    submitSuccessPage.backToYourApplications.click()

    const indexPage = Page.verifyOnPage(IndexPage)
    indexPage.searchNav.click()

    const searchPage = Page.verifyOnPage(SearchPage)
    searchPage.searchBox.type(deviceWearerDetails.lastName)
    searchPage.searchButton.click()
    searchPage.ordersList.contains(`${deviceWearerDetails.firstName} ${deviceWearerDetails.lastName}`).click()

    Page.verifyOnPage(OrderSummaryPage).makeChanges()

    cy.task('setFeatureFlags', testFlags)
    Page.verifyOnPage(ConfirmVariationPage).confirm()
    Page.verifyOnPage(IsAddressChangePage)
  }

  const fillInVariations = (
    variationType: string,
    receiptType: string,
    variationChangeFlow?: boolean,
    variation = variationDetails,
  ) => {
    const isAddressChange = variationType === 'Address Change'
    const isAddressChangePage = Page.verifyOnPage(IsAddressChangePage)
    isAddressChangePage.form.fillInWith(isAddressChange ? 'Yes' : 'No')
    isAddressChangePage.form.saveAndContinueButton.click()
    if (!isAddressChange) {
      const page = Page.verifyOnPage(ServiceRequestTypePage)
      page.form.fillInWith(variationType)
      page.form.continueButton.click()
    }
    const yourDetailsPage = Page.verifyOnPage(NotifyingOrganisationPage)
    yourDetailsPage.form.continueButton.click()

    Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.fillInVariationsDetails({ variationDetails: variation })
    orderSummaryPage.aboutTheDeviceWearerTask.click()
    Page.verifyOnPage(DeviceWearerCheckYourAnswersPage, 'Check your answers').saveAndReturnButton.click()
    orderSummaryPage.riskInformationTask.click()

    if (
      variationType === 'I need to change something else in the form' &&
      interestedParties.notifyingOrganisation === 'PROBATION'
    ) {
      const checkRiskPage = Page.verifyOnPage(InstallationAndRiskCheckRiskPage)
      checkRiskPage.form.fillInWith('No')
      checkRiskPage.form.continueButton.click()
    }

    Page.verifyOnPage(InstallationAndRiskCheckYourAnswersPage, 'Check your answers').saveAndReturnButton.click()

    const newDocumentPage = Page.verifyOnPage(NewDocumentPage)
    newDocumentPage.form.needNewDocumentField.set('Yes')
    newDocumentPage.form.saveAndContinueButton.click()

    const uploadLicencePage = Page.verifyOnPage(UploadLicencePage)
    uploadLicencePage.form.fillInWith({ file: files.licence })
    uploadLicencePage.form.saveAndContinueButton.click()

    const havePhotoPage = Page.verifyOnPage(HavePhotoPage)
    havePhotoPage.form.havePhotoField.set('No')
    havePhotoPage.form.saveAndContinueButton.click()
    Page.verifyOnPage(AttachmentSummaryPage).saveAndReturn()

    orderSummaryPage.submitOrderButton.click()
    const variationSubmitSuccessPage = Page.verifyOnPage(VariationSubmitSuccessPage)
    variationSubmitSuccessPage.receiptButton().click()
    const receiptPage = Page.verifyOnPage(ReceiptPage)
    receiptPage.orderStatusSection.shouldHaveItems([{ key: 'Type', value: receiptType }])
  }
  beforeEach(() => {
    cy.task('resetDB')
    cy.task('reset')
    cy.task('setFeatureFlags', testFlags)

    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PRISON_USER', 'ROLE_PRISON'],
    })

    cy.task('stubFMSCreateDeviceWearer', {
      httpStatus: 200,
      response: { result: [{ id: fmsCaseId, message: '' }] },
    })

    cy.task('stubFMSCreateMonitoringOrder', {
      httpStatus: 200,
      response: { result: [{ id: uuidv4(), message: '' }] },
    })

    cy.task('stubFMSUpdateDeviceWearer', {
      httpStatus: 200,
      response: { result: [{ id: fmsCaseId, message: '' }] },
    })

    cy.task('stubFMSUpdateMonitoringOrder', {
      httpStatus: 200,
      response: { result: [{ id: uuidv4(), message: '' }] },
    })

    cy.task('stubFMSGetCaseState', {
      httpStatus: 200,
      caseId: fmsCaseId,
      state: '11',
    })

    stubAttachments(files, fmsCaseId, hmppsDocumentId, true)

    fillInNewOrder()
  })

  afterEach(() => {
    cy.task('resetFeatureFlags')

    // change name so we can search for order
    deviceWearerDetails.firstName += 'a'
  })

  it('Should able to make REINSTALL_AT_DIFFERENT_ADDRESS change', () => {
    fillInVariations(
      'The device wearer needs to remain at a second or third address during curfew hours.',
      'Changes submitted',
    )
  })

  it('Should able to make REINSTALL_DEVICE change', () => {
    fillInVariations('Address Change', 'Changes submitted')
  })

  it('Should able to make END_MONITORING change', () => {
    fillInVariations(
      "The device wearer's circumstances have changed and all monitoring needs to end.",
      'Monitoring ended',
    )
  })

  it('Should able to make REVOCATION change', () => {
    fillInVariations('The device wearer has been recalled to prison.', 'Monitoring ended')
  })

  it('Should able to make VARIATION change', () => {
    const fullVariationDetails = {
      variationType: 'The curfew hours',
      variationDate: new Date(new Date(Date.now() + 1000 * 60 * 60 * 24 * 20).setHours(0, 0, 0, 0)), // 20 days
      variationDetails: 'Change to address',
    }

    fillInVariations('I need to change something else in the form', 'Changes submitted', true, fullVariationDetails)
  })

  it('Creating a variation from a variation skips is rejection page', () => {
    const fullVariationDetails = {
      variationType: 'The curfew hours',
      variationDate: new Date(new Date(Date.now() + 1000 * 60 * 60 * 24 * 20).setHours(0, 0, 0, 0)), // 20 days
      variationDetails: 'Change to address',
    }

    fillInVariations('I need to change something else in the form', 'Changes submitted', true, fullVariationDetails)

    const indexPage = Page.visit(IndexPage)
    indexPage.searchNav.click()

    const searchPage = Page.verifyOnPage(SearchPage)
    searchPage.searchBox.type(deviceWearerDetails.firstName)
    searchPage.searchButton.click()
    searchPage.ordersList.contains(deviceWearerDetails.firstName).click()

    const summaryPage = Page.verifyOnPage(OrderSummaryPage)
    cy.task('setFeatureFlags', testFlags)
    summaryPage.makeChangesButton.click()

    Page.verifyOnPage(ConfirmVariationPage).confirm()

    Page.verifyOnPage(IsAddressChangePage)
  })
})
