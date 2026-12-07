import DapolMissedInErrorPage from '../../e2e/order/monitoring-conditions/order-type-description/dapol-missed-in-error/dapolMissedInErrorPage'
import HdcPausePage from '../../e2e/order/monitoring-conditions/order-type-description/hdc-pause/hdcPausePage'
import HdcPage from '../../e2e/order/monitoring-conditions/order-type-description/hdc/hdcPage'
import IsspPage from '../../e2e/order/monitoring-conditions/order-type-description/issp/isspPage'
import MonitoringTypePage from '../../e2e/order/monitoring-conditions/order-type-description/monitoring-type/MonitoringTypesPage'
import OffenceTypePage from '../../e2e/order/monitoring-conditions/order-type-description/offence-type/OffenceTypePage'
import OrderTypePage from '../../e2e/order/monitoring-conditions/order-type-description/order-type/OrderTypePage'
import PilotPage from '../../e2e/order/monitoring-conditions/order-type-description/pilot/PilotPage'
import PoliceAreaPage from '../../e2e/order/monitoring-conditions/order-type-description/police-area/PoliceAreaPage'
import PrarrPage from '../../e2e/order/monitoring-conditions/order-type-description/prarr/PrarrPage'
import SentenceTypePage from '../../e2e/order/monitoring-conditions/order-type-description/sentence-type/SentenceTypePage'
import TypesOfMonitoringNeededPage from '../../e2e/order/monitoring-conditions/order-type-description/types-of-monitoring-needed/TypesOfMonitoringNeededPage'
import SingleQuestionFormComponent from '../../pages/components/SingleQuestionFormComponent'
import CvlLicenceCheckPage from '../../pages/order/monitoring-conditions/cvl-licence-check'
import Page from '../../pages/page'

const fillinSingleQuestionFormWith = (form: SingleQuestionFormComponent, value: string) => {
  form.fillInWith(value)
  form.continueButton.click()
}

export default function fillInOrderTypeDescriptionsWith({
  orderType = undefined,
  sentenceType = undefined,
  issp = undefined,
  hdc = undefined,
  pilot = undefined,
  typeOfAcquistiveCrime = undefined,
  policeForceArea = undefined,
  prarr = undefined,
  monitoringCondition = undefined,
  dapolMissedInError = undefined,
  hdcPause = undefined,
  cvlCheck = undefined,
}): void {
  if (orderType) {
    const orderTypePage = Page.verifyOnPage(OrderTypePage)
    fillinSingleQuestionFormWith(orderTypePage.form, orderType)
  }

  // sentence type page
  if (sentenceType) {
    const sentenceTypePage = Page.verifyOnPage(SentenceTypePage)
    fillinSingleQuestionFormWith(sentenceTypePage.form, sentenceType)
  }

  // HDC page
  if (hdc) {
    const hdcPage = Page.verifyOnPage(HdcPage)
    fillinSingleQuestionFormWith(hdcPage.form, hdc)
    if (hdc === 'Yes' && !hdcPause) {
      // eslint-disable-next-line cypress/no-unnecessary-waiting
      cy.wait(1000)
      cy.url().then(url => {
        if (url.includes('order-type-description/hdc-pause')) {
          const hdcPausePage = Page.verifyOnPage(HdcPausePage)
          fillinSingleQuestionFormWith(hdcPausePage.form, hdc)
        }
      })
    }
  }

  if (hdcPause) {
    const hdcPausePage = Page.verifyOnPage(HdcPausePage)
    fillinSingleQuestionFormWith(hdcPausePage.form, hdcPause)
  }

  // Pilot page
  if (pilot) {
    const pilotPage = Page.verifyOnPage(PilotPage)
    fillinSingleQuestionFormWith(pilotPage.form, pilot)
  }
  // Type of Acquistive Crime
  if (typeOfAcquistiveCrime) {
    const offenceTypePage = Page.verifyOnPage(OffenceTypePage)
    fillinSingleQuestionFormWith(offenceTypePage.form, typeOfAcquistiveCrime)
  }

  // Police force area
  if (policeForceArea) {
    const policeAreaPage = Page.verifyOnPage(PoliceAreaPage)
    fillinSingleQuestionFormWith(policeAreaPage.form, policeForceArea)
  }

  // ISSP
  if (issp) {
    const isspPage = Page.verifyOnPage(IsspPage)
    fillinSingleQuestionFormWith(isspPage.form, issp)
  }

  // Dapol missed in error
  if (dapolMissedInError) {
    const dapolMissedInErrorPage = Page.verifyOnPage(DapolMissedInErrorPage)
    fillinSingleQuestionFormWith(dapolMissedInErrorPage.form, dapolMissedInError)
  }

  // PRARR
  if (prarr) {
    const prarrPage = Page.verifyOnPage(PrarrPage)
    fillinSingleQuestionFormWith(prarrPage.form, prarr)
  }

  // CVL Check
  if (cvlCheck) {
    const cvlCheckPage = Page.verifyOnPage(CvlLicenceCheckPage)
    cvlCheckPage.continueButton.click()
    Page.verifyOnPage(TypesOfMonitoringNeededPage)
  }

  // Monitoring conditions
  if (monitoringCondition && typeof monitoringCondition === 'string' && !cvlCheck) {
    const monitoringConditionPage = Page.verifyOnPage(MonitoringTypePage)
    fillinSingleQuestionFormWith(monitoringConditionPage.form, monitoringCondition)
  }
}
