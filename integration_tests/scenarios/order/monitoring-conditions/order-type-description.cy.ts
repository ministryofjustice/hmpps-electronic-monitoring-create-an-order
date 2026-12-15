import Page from '../../../pages/page'
import OrderSummaryPage from '../../../pages/order/summary'
import { createFakeAdultDeviceWearer, createFakeInterestedParties, createFakeAddress } from '../../../mockApis/faker'
import TrailMonitoringPage from '../../../pages/order/monitoring-conditions/trail-monitoring'
import MonitoringConditionsCheckYourAnswersPage from '../../../pages/order/monitoring-conditions/check-your-answers'
import fillInTagAtSourceWith from '../../../utils/scenario-flows/tag-at-source.cy'
import TypesOfMonitoringNeededPage from '../../../e2e/order/monitoring-conditions/order-type-description/types-of-monitoring-needed/TypesOfMonitoringNeededPage'
import createNewOrder from '../../../utils/scenario-flows/create-new-order.cy'
import fillInInterestedPartiesWith from '../../../utils/scenario-flows/interested-parties.cy'
import { fillInGeneralOrderDetailsWith } from '../../../utils/scenario-flows/general-order-details'
import { stubGetPersonByPrisonNumber } from '../../../mockApis/corePersonRecord'
import { stubGetLicenceById, stubGetLicenceSummaryByPrisonNumber } from '../../../mockApis/cvl'
import fillInAboutTheDeviceWearer from '../../../utils/scenario-flows/about-the-device-wearer-flow.cy'
import DeviceWearerCheckYourAnswersPage from '../../../pages/order/about-the-device-wearer/check-your-answers'
import fillInOrderTypeDescriptionsWith from '../../../utils/scenario-flows/orderTypeDescription'

const mockLicenceResponse = require('./mock-cvl-licence-response.json') as Record<string, unknown>

context('Order type descriptions', () => {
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

  let orderSummaryPage: OrderSummaryPage

  const trailMonitoringOrder = {
    startDate: new Date(currentDate.getFullYear(), 11, 1),
    endDate: new Date(currentDate.getFullYear() + 1, 11, 1, 23, 59, 0),
  }
  beforeEach(() => {
    cy.task('resetDB')
    cy.task('reset')
  })

  afterEach(() => {
    cy.task('resetFeatureFlags')
  })

  const verifyValueInCheckYourAnswerPage = (
    page: MonitoringConditionsCheckYourAnswersPage,
    label: string,
    value?: string,
  ) => {
    if (value) {
      page.monitoringConditionsSection.shouldHaveItem(label, value)
    } else {
      page.monitoringConditionsSection.shouldNotHaveItem(label)
    }
  }

  const verifyResult = ({
    monitoringOrderTypeDescription,
    trailMonitoring = trailMonitoringOrder,
    installationLocation = undefined,
    installationAppointment = undefined,
    installationAddressDetails = undefined,
  }) => {
    const trailMonitoringPage = Page.verifyOnPage(TrailMonitoringPage)
    trailMonitoringPage.form.fillInWith(trailMonitoring)
    trailMonitoringPage.form.saveAndContinueButton.click()

    const monitoringConditionsListPage = Page.verifyOnPage(TypesOfMonitoringNeededPage)
    monitoringConditionsListPage.form.fillInWith('No')
    monitoringConditionsListPage.form.saveAndContinueButton.click()

    if (installationLocation) {
      fillInTagAtSourceWith(installationLocation, installationAppointment, installationAddressDetails)
    }

    const page = Page.verifyOnPage(MonitoringConditionsCheckYourAnswersPage, 'Check your answer')
    const expectedOrderTypes = { License: 'Post Release', 'Court order': 'Community' }
    const expectedOrderType =
      expectedOrderTypes[monitoringOrderTypeDescription.orderType] ?? monitoringOrderTypeDescription.orderType
    verifyValueInCheckYourAnswerPage(
      page,
      'What type of order includes electronic monitoring as a condition?',
      expectedOrderType,
    )

    verifyValueInCheckYourAnswerPage(
      page,
      'What type of sentence has the device wearer been given?',
      monitoringOrderTypeDescription.sentenceType,
    )

    verifyValueInCheckYourAnswerPage(
      page,
      'Is the device wearer on a Home Detention Curfew (HDC)?',
      monitoringOrderTypeDescription.hdc,
    )

    verifyValueInCheckYourAnswerPage(
      page,
      'What pathfinder or programme is the device wearer part of?',
      monitoringOrderTypeDescription.pilot,
    )

    verifyValueInCheckYourAnswerPage(
      page,
      'What type of acquisitive crime offence did the device wearer commit?',
      monitoringOrderTypeDescription.typeOfAcquistiveCrime,
    )

    verifyValueInCheckYourAnswerPage(
      page,
      "Which police force area is the device wearer's release address in?",
      monitoringOrderTypeDescription.policeForceArea,
    )

    verifyValueInCheckYourAnswerPage(
      page,
      'Is the device wearer on the Intensive Supervision and Surveillance Programme (ISSP)?',
      monitoringOrderTypeDescription.issp,
    )

    verifyValueInCheckYourAnswerPage(
      page,
      'Has the device wearer been released on a Presumptive Risk Assessed Release Review (P-RARR)?',
      monitoringOrderTypeDescription.prarr,
    )

    // Monitoring conditions
    verifyValueInCheckYourAnswerPage(
      page,
      'What monitoring does the device wearer need?',
      monitoringOrderTypeDescription.monitoringCondition,
    )

    // Dapol missed in error
    verifyValueInCheckYourAnswerPage(
      page,
      'Are you submitting this form because DAPOL was missed in error at point of release?',
      monitoringOrderTypeDescription.dapolMissedInError,
    )
  }

  it('Notification org is prison, full HDC and pilot flow', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PRISON_USER', 'ROLE_PRISON'],
    })

    const interestedParties = createFakeInterestedParties('Prison', 'Home Office', 'Altcourse Prison', null)
    createNewOrder({
      notifyingOrganisation: interestedParties,
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.aboutTheDeviceWearerTask.click()

    const monitoringOrderTypeDescription = {
      sentenceType: 'Standard Determinate Sentence',
      hdc: 'Yes',
      pilot: 'GPS acquisitive crime (EMAC)',
      typeOfAcquistiveCrime: 'Aggravated Burglary',
      policeForceArea: 'Kent',
      prarr: 'Yes',
      monitoringCondition: 'Trail monitoring',
    }

    fillInGeneralOrderDetailsWith({
      deviceWearerDetails,
      interestedParties,
      primaryAddressDetails,
      monitoringOrderTypeDescription,
      newDeviceWearerFlow: true,
    })

    verifyResult({ monitoringOrderTypeDescription })
  })

  it('Notification org is prison, PRARR no', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PRISON_USER', 'ROLE_PRISON'],
    })

    const interestedParties = createFakeInterestedParties('Prison', 'Home Office', null, null)

    createNewOrder({
      notifyingOrganisation: interestedParties,
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.aboutTheDeviceWearerTask.click()

    const monitoringOrderTypeDescription = {
      sentenceType: 'Extended Determinate Sentence',
      prarr: 'Yes',
      monitoringCondition: 'Trail monitoring',
    }

    fillInGeneralOrderDetailsWith({
      deviceWearerDetails,
      interestedParties,
      primaryAddressDetails,
      monitoringOrderTypeDescription,
      newDeviceWearerFlow: true,
    })
    verifyResult({ monitoringOrderTypeDescription })
  })

  it('Notification org is YCS, sentence Section 250', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PRISON_USER', 'ROLE_PRISON'],
    })

    const interestedParties = createFakeInterestedParties('Youth Custody Service', 'Home Office', 'London', null)

    createNewOrder({
      notifyingOrganisation: interestedParties,
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.aboutTheDeviceWearerTask.click()

    const monitoringOrderTypeDescription = {
      sentenceType: 'Section 250 / Section 91',
      prarr: 'Yes',
      monitoringCondition: 'Trail monitoring',
    }

    fillInGeneralOrderDetailsWith({
      deviceWearerDetails,
      interestedParties,
      primaryAddressDetails,
      monitoringOrderTypeDescription,
      newDeviceWearerFlow: true,
    })
    verifyResult({ monitoringOrderTypeDescription })
  })

  it('Notification org is YCS, sentence Section DTO, Issp yes', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PRISON_USER', 'ROLE_PRISON'],
    })

    const interestedParties = createFakeInterestedParties('Youth Custody Service', 'Home Office', 'London', null)

    createNewOrder({
      notifyingOrganisation: interestedParties,
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.aboutTheDeviceWearerTask.click()

    const monitoringOrderTypeDescription = {
      sentenceType: 'Detention and Training Order',
      issp: 'Yes',
      prarr: 'Yes',
      monitoringCondition: 'Trail monitoring',
    }

    fillInGeneralOrderDetailsWith({
      deviceWearerDetails,
      interestedParties,
      primaryAddressDetails,
      monitoringOrderTypeDescription,
      newDeviceWearerFlow: true,
    })
    verifyResult({ monitoringOrderTypeDescription })
  })

  it('Notification org is Probation, order type Post Release, sentence Section SDS, Pilot DAPOL, HDC no', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PROBATION'],
    })

    const interestedParties = createFakeInterestedParties(
      'Probation service',
      'Probation',
      null,
      'Kent, Surrey & Sussex',
    )

    createNewOrder({
      notifyingOrganisation: interestedParties,
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    const probationDeliveryUnit = {
      unit: 'Surrey',
    }

    orderSummaryPage.interestedPartiesTask.click()
    fillInInterestedPartiesWith({
      responsibleOfficer: interestedParties.responsibleOfficer,
      responsibleOrganisation: {
        responsibleOrganisation: interestedParties.responsibleOrganisation,
        probationRegion: interestedParties.responsibleOrganisationRegion,
      },
      pdu: probationDeliveryUnit.unit,
      continueOnCya: true,
    })

    const monitoringOrderTypeDescription = {
      orderType: 'License',
      sentenceType: 'Standard Determinate Sentence',
      hdc: 'No',
      prarr: 'Yes',
      pilot: 'Domestic Abuse Perpetrator on Licence (DAPOL)',
      monitoringCondition: 'Trail monitoring',
      dapolMissedInError: 'Yes',
    }

    fillInGeneralOrderDetailsWith({
      deviceWearerDetails,
      interestedParties,
      primaryAddressDetails,
      monitoringOrderTypeDescription,
      probationDeliveryUnit,
      newDeviceWearerFlow: true,
    })
    verifyResult({ monitoringOrderTypeDescription })
  })

  it('Notification org is Probation, order type Court order, sentence Section SDS, Pilot DAPOL, HDC no', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PROBATION'],
    })

    const interestedParties = createFakeInterestedParties(
      'Probation service',
      'Probation',
      null,
      'Kent, Surrey & Sussex',
    )

    createNewOrder({
      notifyingOrganisation: interestedParties,
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    const probationDeliveryUnit = {
      unit: 'Surrey',
    }

    orderSummaryPage.interestedPartiesTask.click()
    fillInInterestedPartiesWith({
      responsibleOfficer: interestedParties.responsibleOfficer,
      responsibleOrganisation: {
        responsibleOrganisation: interestedParties.responsibleOrganisation,
        probationRegion: interestedParties.responsibleOrganisationRegion,
      },
      pdu: probationDeliveryUnit.unit,
      continueOnCya: true,
    })

    const monitoringOrderTypeDescription = {
      orderType: 'Court order',
      sentenceType: 'Supervision Default Order',
      monitoringCondition: 'Trail monitoring',
    }

    fillInGeneralOrderDetailsWith({
      deviceWearerDetails,
      interestedParties,
      primaryAddressDetails,
      monitoringOrderTypeDescription,
      probationDeliveryUnit,
      newDeviceWearerFlow: true,
    })

    verifyResult({ monitoringOrderTypeDescription })
  })

  it('Notification org is Probation, order type Court order, sentence Section SDS, Pilot DAPOL, HDC no', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'PROBATION'],
    })

    const interestedParties = createFakeInterestedParties(
      'Probation service',
      'Probation',
      null,
      'Kent, Surrey & Sussex',
    )

    createNewOrder({
      notifyingOrganisation: interestedParties,
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    const probationDeliveryUnit = {
      unit: 'Surrey',
    }

    orderSummaryPage.interestedPartiesTask.click()
    fillInInterestedPartiesWith({
      responsibleOfficer: interestedParties.responsibleOfficer,
      responsibleOrganisation: {
        responsibleOrganisation: interestedParties.responsibleOrganisation,
        probationRegion: interestedParties.responsibleOrganisationRegion,
      },
      pdu: probationDeliveryUnit.unit,
      continueOnCya: true,
    })

    const monitoringOrderTypeDescription = {
      orderType: 'Court order',
      sentenceType: 'Suspended Sentence',
      monitoringCondition: 'Trail monitoring',
    }

    fillInGeneralOrderDetailsWith({
      deviceWearerDetails,
      interestedParties,
      primaryAddressDetails,
      monitoringOrderTypeDescription,
      newDeviceWearerFlow: true,
    })
    verifyResult({ monitoringOrderTypeDescription })
  })

  it('Notification org is home office', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'HOME_OFFICE'],
    })

    const interestedParties = createFakeInterestedParties('Home Office', 'Home Office', null, null)

    createNewOrder({
      notifyingOrganisation: interestedParties,
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.aboutTheDeviceWearerTask.click()

    const installationLocation = {
      location: 'At a prison',
    }

    const installationAppointment = {
      placeName: 'Sudbury Prison',
      appointmentDate: new Date(new Date(Date.now() + 1000 * 60 * 60 * 24 * 15).setHours(13, 0, 0, 0)),
    }

    const installationAddressDetails = createFakeAddress()
    const monitoringOrderTypeDescription = {
      monitoringCondition: 'Trail monitoring',
    }

    const trailMonitoringOrderWithDeviceType = {
      startDate: new Date(currentDate.getFullYear(), 11, 1),
      endDate: null,
      deviceType: 'A fitted GPS tag',
    }

    fillInGeneralOrderDetailsWith({
      deviceWearerDetails,
      interestedParties,
      primaryAddressDetails,
      monitoringOrderTypeDescription,
      newDeviceWearerFlow: true,
    })
    verifyResult({
      monitoringOrderTypeDescription,
      trailMonitoring: trailMonitoringOrderWithDeviceType,
      installationLocation,
      installationAppointment,
      installationAddressDetails,
    })
  })

  it('Notification org is Civil', () => {
    cy.task('stubSignIn', {
      name: 'Cemor Stubs',
      roles: ['ROLE_EM_CEMO__CREATE_ORDER', 'HOME_OFFICE'],
    })

    const interestedParties = createFakeInterestedParties(
      'Civil and County Court',
      'Home Office',
      'Bedford County and Civil Court',
      null,
    )

    createNewOrder({
      notifyingOrganisation: interestedParties,
    })

    orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)

    orderSummaryPage.aboutTheDeviceWearerTask.click()

    const monitoringOrderTypeDescription = {
      monitoringCondition: 'Trail monitoring',
    }

    fillInGeneralOrderDetailsWith({
      deviceWearerDetails,
      interestedParties,
      primaryAddressDetails,
      monitoringOrderTypeDescription,
      newDeviceWearerFlow: true,
    })
    verifyResult({ monitoringOrderTypeDescription })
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

    const interestedParties = createFakeInterestedParties('Prison', 'Probation', undefined, 'North West')
    createNewOrder({
      notifyingOrganisation: interestedParties,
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
    cyaPage.saveAndReturnButton.click()

    const monitoringOrderTypeDescription = {
      sentenceType: 'Extended Determinate Sentence',
      prarr: 'Yes',
      cvlCheck: true,
    }

    fillInOrderTypeDescriptionsWith(monitoringOrderTypeDescription)
    // verifyResult({ monitoringOrderTypeDescription })
  })
})
