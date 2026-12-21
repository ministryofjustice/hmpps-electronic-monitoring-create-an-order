import { createFakeAddress, createFakeAdultDeviceWearer, createFakeInterestedParties } from '../../mockApis/faker'
import IndexPage from '../../pages'
import SubmitSuccessPage from '../../pages/order/submit-success'
import OrderSummaryPage from '../../pages/order/summary'
import fillInNewOrderWith from './fill-in-new-order'
import Page from '../../pages/page'
import SearchPage from '../../pages/search'
import createNewOrder from './create-new-order.cy'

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

const interestedParties = createFakeInterestedParties('Prison', 'Home Office', 'Altcourse Prison', null)
const monitoringOrderTypeDescription = {
  sentenceType: 'Standard Determinate Sentence',
  hdc: 'Yes',
  pilot: 'GPS acquisitive crime (EMAC)',
  typeOfAcquistiveCrime: 'Aggravated Burglary',
  policeForceArea: 'Kent',
  prarr: 'Yes',
  monitoringCondition: ['Trail monitoring'],
}

export default function fillInNewOrder({ startDate = null, files, newDeviceWearerFlow = false }): void {
  const trailMonitoringDetails = { ...trail, startDate: startDate || trail.startDate }

  createNewOrder({
    notifyingOrganisation: interestedParties,
  })

  const orderSummaryPage = Page.verifyOnPage(OrderSummaryPage)
  fillInNewOrderWith({
    deviceWearerDetails,
    responsibleAdultDetails: undefined,
    primaryAddressDetails,
    secondaryAddressDetails: undefined,
    interestedParties,
    installationAndRisk,
    monitoringOrderTypeDescription,
    installationAddressDetails: undefined,
    trailMonitoringDetails,
    enforcementZoneDetails: undefined,
    alcoholMonitoringDetails: undefined,
    curfewReleaseDetails: undefined,
    curfewConditionDetails: undefined,
    curfewTimetable: undefined,
    attendanceMonitoringDetails: undefined,
    files,
    probationDeliveryUnit: undefined,
    installationLocation: undefined,
    installationAppointment: undefined,
    newDeviceWearerFlow,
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
}
