import DapolMissedInErrorPage from '../../e2e/order/about-the-order/dapol-missed-in-error/dapolMissedInErrorPage'
import HdcPausePage from '../../e2e/order/about-the-order/hdc-pause/hdcPausePage'
import HdcPage from '../../e2e/order/about-the-order/hdc/hdcPage'
import IsspPage from '../../e2e/order/about-the-order/issp/isspPage'
import MonitoringTypePage from '../../e2e/order/monitoring-conditions/order-type-description/monitoring-type/MonitoringTypesPage'
import OffenceTypePage from '../../e2e/order/about-the-order/offence-type/OffenceTypePage'
import OrderTypePage from '../../e2e/order/about-the-order/order-type/OrderTypePage'
import PilotPage from '../../e2e/order/about-the-order/pilot/PilotPage'
import PoliceAreaPage from '../../e2e/order/about-the-order/police-area/PoliceAreaPage'
import PrarrPage from '../../e2e/order/about-the-order/prarr/PrarrPage'
import SentenceTypePage from '../../e2e/order/about-the-order/sentence-type/SentenceTypePage'
import TypesOfMonitoringNeededPage from '../../e2e/order/monitoring-conditions/order-type-description/types-of-monitoring-needed/TypesOfMonitoringNeededPage'
import SingleQuestionFormComponent from '../../pages/components/SingleQuestionFormComponent'
import AboutTheOrderCheckYourAnswersPage from '../../pages/order/about-the-order/check-your-answers'
import CvlLicenceCheckPage from '../../pages/order/monitoring-conditions/cvl-licence-check'
import Page from '../../pages/page'

const verifyAnswer = (page: AboutTheOrderCheckYourAnswersPage, label: string, value?: string) => {
  if (value) {
    page.orderDetailsSection.shouldHaveItem(label, value)
  } else {
    page.orderDetailsSection.shouldNotHaveItem(label)
  }
}

const expectedOrderTypes = { License: 'Post Release', 'Court order': 'Community' }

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
  aboutOrderVisiable = true,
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
  }
  if (aboutOrderVisiable) {
    if (cvlCheck || (monitoringCondition && typeof monitoringCondition === 'string')) {
      const checkYourAnswersPage = Page.verifyOnPage(AboutTheOrderCheckYourAnswersPage, {}, {}, 'Check your answers')
      verifyAnswer(
        checkYourAnswersPage,
        'What type of order includes electronic monitoring as a condition?',
        expectedOrderTypes[orderType as string] ?? orderType,
      )
      verifyAnswer(checkYourAnswersPage, 'What type of sentence has the device wearer been given?', sentenceType)
      verifyAnswer(checkYourAnswersPage, 'Is the device wearer on a Home Detention Curfew (HDC)?', hdc)
      verifyAnswer(checkYourAnswersPage, 'What pathfinder or programme is the device wearer part of?', pilot)
      verifyAnswer(
        checkYourAnswersPage,
        'What type of acquisitive crime offence did the device wearer commit?',
        typeOfAcquistiveCrime,
      )
      verifyAnswer(
        checkYourAnswersPage,
        "Which police force area is the device wearer's release address in?",
        policeForceArea,
      )
      verifyAnswer(
        checkYourAnswersPage,
        'Is the device wearer on the Intensive Supervision and Surveillance Programme (ISSP)?',
        issp,
      )
      verifyAnswer(
        checkYourAnswersPage,
        'Has the device wearer been released on a Presumptive Risk Assessed Release Review (P-RARR)?',
        prarr,
      )
      verifyAnswer(
        checkYourAnswersPage,
        'Are you submitting this form because DAPOL was missed in error at point of release?',
        dapolMissedInError,
      )
      checkYourAnswersPage.continue()
    } else {
      const aboutTheOrderCheckYourAnswersPage = Page.verifyOnPage(
        AboutTheOrderCheckYourAnswersPage,
        {},
        {},
        'Check your answers ',
      )
      aboutTheOrderCheckYourAnswersPage.continueButton().click()
    }
  }
  if (cvlCheck) {
    Page.verifyOnPage(TypesOfMonitoringNeededPage)
  }

  // Monitoring conditions
  if (monitoringCondition && typeof monitoringCondition === 'string' && !cvlCheck) {
    const monitoringConditionPage = Page.verifyOnPage(MonitoringTypePage)
    fillinSingleQuestionFormWith(monitoringConditionPage.form, monitoringCondition)
  }
}
