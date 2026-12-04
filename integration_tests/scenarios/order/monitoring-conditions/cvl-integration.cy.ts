import Page from '../../../pages/page'
import mockLicenceResponse from './mock-cvl-licence-response.json'
import OrderSummaryPage from '../../../pages/order/summary'
import { createFakeAdultDeviceWearer, createFakeInterestedParties, createFakeAddress } from '../../../mockApis/faker'
import createNewOrder from '../../../utils/scenario-flows/create-new-order.cy'
import { stubGetPersonByPrisonNumber } from '../../../mockApis/corePersonRecord'
import fillInAboutTheDeviceWearer from '../../../utils/scenario-flows/about-the-device-wearer-flow.cy'
import DeviceWearerCheckYourAnswersPage from '../../../pages/order/about-the-device-wearer/check-your-answers'
import { stubGetLicenceById, stubGetLicenceSummaryByPrisonNumber } from '../../../mockApis/cvl'
import CvlLicenceCheckPage from '../../../pages/order/monitoring-conditions/cvl-licence-check'
import OrderTypePage from '../../../e2e/order/monitoring-conditions/order-type-description/order-type/OrderTypePage'

context('Populate monitoring conditions from cvl', () => {
  const mockCprResponse = {
    firstName: 'URHREEDE',
    middleNames: 'ANGELLE SHANIR',
    lastName: 'BOBBIQUA',
    dateOfBirth: '1974-05-08',
    disability: null,
    interestToImmigration: null,
    title: {
      code: null,
      description: null,
    },
    sex: {
      code: 'M',
      description: 'Male',
    },
    sexualOrientation: {
      code: null,
      description: null,
    },
    religion: {
      code: 'RAST',
      description: 'Rastafari',
    },
    ethnicity: {
      code: 'M9',
      description: 'Mixed : Any other background',
    },
    aliases: [
      {
        firstName: 'DYFREIICO',
        lastName: 'JODERLY',
        middleNames: null,
        title: {
          code: null,
          description: null,
        },
        sex: {
          code: 'M',
          description: 'Male',
        },
      },
    ],
    nationalities: [
      {
        code: 'BRIT',
        description: 'British',
      },
    ],
    addresses: [
      {
        cprAddressId: '0a314d09-99f7-4bea-979e-f67f3315269a',
        noFixedAbode: false,
        startDate: '2012-03-01',
        startDateTime: '2012-03-01T00:00:00',
        endDate: null,
        endDateTime: null,
        postcode: 'X27 8OS',
        subBuildingName: null,
        buildingName: null,
        buildingNumber: '20',
        thoroughfareName: null,
        dependentLocality: null,
        postTown: 'SomeWhere',
        county: 'SomeCounty',
        country: null,
        countryCode: null,
        uprn: null,
        status: {
          code: 'M',
          description: null,
        },
        comment: null,
        typeVerified: null,
        usages: [],
        contacts: [
          {
            type: {
              code: 'MOBILE',
              description: null,
            },
            value: '07403825555',
          },
        ],
      },
    ],
    identifiers: {
      crns: ['B123435'],
      prisonNumbers: ['A1234BC'],
      defendantIds: [],
      cids: [],
      pncs: ['1991/0078050W'],
      cros: ['078050/91E'],
      nationalInsuranceNumbers: [],
      driverLicenseNumbers: [],
      arrestSummonsNumbers: [],
      otherIdentifiers: [],
    },
  }

  const mockLicenceSummaryResponse = [
    {
      id: 1,
      kind: 'CRD',
      licenceType: 'AP',
      policyVersion: 'V4_0',
      version: '1.0',
      statusCode: 'ACTIVE',
      prisonNumber: 'A1234BC',
      bookingId: 1239469,
      crn: 'CRN123456',
      approvedByUsername: 'TEST_USER',
      approvedDateTime: '2026-09-16T16:12:43',
      createdByUsername: 'TEST_USER',
      createdDateTime: '2026-09-16T16:03:14',
      updatedByUsername: 'TEST_USER',
      updatedDateTime: '2026-09-18T16:09:34',
      isInPssPeriod: false,
    },
  ]

  createFakeAdultDeviceWearer()
  createFakeAddress()

  let orderSummaryPage: OrderSummaryPage

  beforeEach(() => {
    cy.task('resetDB')
    cy.task('reset')
  })

  afterEach(() => {
    cy.task('resetFeatureFlags')
  })

  it('Notification org is prison, licence exists and should show the licence check page', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PRISON_USER', 'ROLE_PRISON'],
    })

    stubGetPersonByPrisonNumber({
      httpStatus: 200,
      body: mockCprResponse,
      searchId: 'A1234BC',
    })

    stubGetLicenceSummaryByPrisonNumber({
      httpStatus: 200,
      body: mockLicenceSummaryResponse,
      searchId: 'A1234BC',
    })

    stubGetLicenceById({
      httpStatus: 200,
      body: mockLicenceResponse,
      searchId: '1',
    })

    createNewOrder({
      notifyingOrganisation: createFakeInterestedParties('Prison', 'Probation', undefined, 'North West'),
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.aboutTheDeviceWearerTask.click()

    const partiDeviceWearerDetails = {
      nomisId: 'A1234BC',
      genderIdentity: 'Male',
      is18: true,
      disabilities: 'The device wearer does not have any of the disabilities or health conditions listed',
      otherDisability: null,
      interpreterRequired: false,
      language: '',
      hideContactNumberPage: false,
      hasFixedAddress: 'Yes',
    }
    fillInAboutTheDeviceWearer({
      deviceWearerDetails: partiDeviceWearerDetails,
      notifyingOrganisation: 'Prison',
      primaryAddressDetails: {
        addressLine1: '20',
        addressLine2: 'Somewhere',
        addressLine3: 'Somecounty',
        postcode: 'X27 8OS',
      },
      loadFromCPR: true,
    })
    const cyaPage = Page.verifyOnPage(DeviceWearerCheckYourAnswersPage, 'Check your answer')

    cyaPage.personDetailsSection.shouldExist()
    cyaPage.personDetailsSection.shouldHaveItems([
      { key: "What is the device wearer's first name?", value: 'Urhreede' },
      { key: "What is the device wearer's middle name? (optional)", value: 'Angelle Shanir' },
      { key: "What is the device wearer's last name?", value: 'Bobbiqua' },
      { key: "What is the device wearer's preferred name or names? (optional)", value: 'Dyfreiico Joderly' },
      { key: "What is the device wearer's date of birth?", value: '08/05/1974' },
      { key: 'What is the sex of the device wearer?', value: 'Male' },
      { key: "What is the device wearer's gender?", value: partiDeviceWearerDetails.genderIdentity },
      {
        key: 'Does the device wearer have any of the disabilities or health conditions listed?',
        value: partiDeviceWearerDetails.disabilities,
      },
      { key: 'What language does the interpreter need to use?', value: '' },
      { key: 'Is an interpreter needed?', value: 'No' },
    ])
    cyaPage.identityNumbersSection.shouldExist()
    cyaPage.identityNumbersSection.shouldHaveItems([{ key: 'Prison number', value: 'A1234BC' }])
    cyaPage.identityNumbersSection.shouldHaveItems([{ key: 'Police National Computer (PNC)', value: '1991/0078050W' }])
    cyaPage.identityNumbersSection.shouldHaveItems([{ key: 'Case Reference Number (CRN)', value: 'B123435' }])

    cyaPage.contactDetailsSection.shouldExist()
    cyaPage.contactDetailsSection.shouldHaveItems([
      { key: "What is the device wearer's telephone number?", value: '07403825555' },
      { key: 'Does the device wearer have a contact telephone number?', value: 'Yes' },
    ])

    cyaPage.deviceWearerAddressesSection.shouldExist()
    cyaPage.deviceWearerAddressesSection.shouldHaveItems([
      { key: 'Does the device wearer have a fixed address?', value: 'Yes' },
      { key: "What is the device wearer's main address?", value: '20, Somewhere, Somecounty, X27 8OS' },
    ])

    cyaPage.saveAndReturnButton.click()

    const cvlCheckPage = Page.verifyOnPage(CvlLicenceCheckPage)
    cvlCheckPage.continueButton.click()
  })

  it('Notification org is prison, licence does not exist and should not show the licence check page', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PRISON_USER', 'ROLE_PRISON'],
    })

    stubGetPersonByPrisonNumber({
      httpStatus: 200,
      body: mockCprResponse,
      searchId: 'A1234BC',
    })

    stubGetLicenceSummaryByPrisonNumber({
      httpStatus: 200,
      body: {},
      searchId: 'A1234BC',
    })

    stubGetLicenceById({
      httpStatus: 200,
      body: {},
      searchId: '1',
    })

    createNewOrder({
      notifyingOrganisation: createFakeInterestedParties('Prison', 'Probation', undefined, 'North West'),
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.aboutTheDeviceWearerTask.click()

    const partiDeviceWearerDetails = {
      nomisId: 'A1234BC',
      genderIdentity: 'Male',
      is18: true,
      disabilities: 'The device wearer does not have any of the disabilities or health conditions listed',
      otherDisability: null,
      interpreterRequired: false,
      language: '',
      hideContactNumberPage: false,
      hasFixedAddress: 'Yes',
    }
    fillInAboutTheDeviceWearer({
      deviceWearerDetails: partiDeviceWearerDetails,
      notifyingOrganisation: 'Prison',
      primaryAddressDetails: {
        addressLine1: '20',
        addressLine2: 'Somewhere',
        addressLine3: 'Somecounty',
        postcode: 'X27 8OS',
      },
      loadFromCPR: true,
    })
    const cyaPage = Page.verifyOnPage(DeviceWearerCheckYourAnswersPage, 'Check your answer')

    cyaPage.personDetailsSection.shouldExist()
    cyaPage.personDetailsSection.shouldHaveItems([
      { key: "What is the device wearer's first name?", value: 'Urhreede' },
      { key: "What is the device wearer's middle name? (optional)", value: 'Angelle Shanir' },
      { key: "What is the device wearer's last name?", value: 'Bobbiqua' },
      { key: "What is the device wearer's preferred name or names? (optional)", value: 'Dyfreiico Joderly' },
      { key: "What is the device wearer's date of birth?", value: '08/05/1974' },
      { key: 'What is the sex of the device wearer?', value: 'Male' },
      { key: "What is the device wearer's gender?", value: partiDeviceWearerDetails.genderIdentity },
      {
        key: 'Does the device wearer have any of the disabilities or health conditions listed?',
        value: partiDeviceWearerDetails.disabilities,
      },
      { key: 'What language does the interpreter need to use?', value: '' },
      { key: 'Is an interpreter needed?', value: 'No' },
    ])
    cyaPage.identityNumbersSection.shouldExist()
    cyaPage.identityNumbersSection.shouldHaveItems([{ key: 'Prison number', value: 'A1234BC' }])
    cyaPage.identityNumbersSection.shouldHaveItems([{ key: 'Police National Computer (PNC)', value: '1991/0078050W' }])
    cyaPage.identityNumbersSection.shouldHaveItems([{ key: 'Case Reference Number (CRN)', value: 'B123435' }])

    cyaPage.contactDetailsSection.shouldExist()
    cyaPage.contactDetailsSection.shouldHaveItems([
      { key: "What is the device wearer's telephone number?", value: '07403825555' },
      { key: 'Does the device wearer have a contact telephone number?', value: 'Yes' },
    ])

    cyaPage.deviceWearerAddressesSection.shouldExist()
    cyaPage.deviceWearerAddressesSection.shouldHaveItems([
      { key: 'Does the device wearer have a fixed address?', value: 'Yes' },
      { key: "What is the device wearer's main address?", value: '20, Somewhere, Somecounty, X27 8OS' },
    ])

    cyaPage.saveAndReturnButton.click()

    Page.verifyOnPage(OrderTypePage)
  })
})
