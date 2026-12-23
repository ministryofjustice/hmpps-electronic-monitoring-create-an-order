import paths from '../../../constants/paths'
import { Order } from '../../../models/Order'
import { createAnswer, AnswerOptions } from '../../../utils/views/checkYourAnswers'
import I18n from '../../../types/i18n'
import { lookup } from '../../../utils/views/displayHelpers'
import { formatDateTime } from '../../../utils/dateTime'

const createAboutTheOrderAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  const answers = []
  const data = order.monitoringConditions
  const notifyingOrg = order.interestedParties?.notifyingOrganisation
  if (notifyingOrg === 'PROBATION' && data.orderType !== null) {
    const path = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.ORDER_TYPE
    answers.push(
      createAnswer(
        content.pages.monitoringConditions.questions.orderType.text,
        lookup(content.reference.orderTypes, data.orderType),
        path.replace(':orderId', order.id),
        answerOpts,
      ),
    )
  }

  if (data.sentenceType && data.sentenceType !== null) {
    const question =
      data.orderType === 'BAIL'
        ? 'What type of bail has the device wearer been given?'
        : 'What type of sentence has the device wearer been given?'

    const path = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.SENTENCE_TYPE
    answers.push(
      createAnswer(
        question,
        lookup(content.reference.sentenceTypes, data.sentenceType),
        path.replace(':orderId', order.id),
        answerOpts,
      ),
    )
  }

  if (data.hdc !== undefined && data.hdc !== null && data.hdc !== 'UNKNOWN' && data.sentenceType !== 'SECTION_91') {
    const hdcPath = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.HDC
    answers.push(
      createAnswer(
        content.pages.monitoringConditions.questions.hdc.text,
        lookup(content.reference.yesNoUnknown, data.hdc),
        hdcPath.replace(':orderId', order.id),
        answerOpts,
      ),
    )
  }

  if (data.issp !== undefined && data.issp !== null && data.issp !== 'UNKNOWN') {
    const isspPath = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.ISSP
    answers.push(
      createAnswer(
        content.pages.monitoringConditions.questions.issp.text,
        lookup(content.reference.yesNoUnknown, data.issp),
        isspPath.replace(':orderId', order.id),
        answerOpts,
      ),
    )
  }

  if (data.pilot !== undefined && data.pilot !== null && data.pilot !== 'DOMESTIC_ABUSE_PROTECTION_ORDER') {
    let text = lookup(content.reference.pilots, data.pilot)
    const pilotPath = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PATHFINDER_PROGRAMME
    if (data.pilot === 'GPS_ACQUISITIVE_CRIME_HOME_DETENTION_CURFEW' || data.pilot === 'GPS_ACQUISITIVE_CRIME_PAROLE') {
      text = 'GPS acquisitive crime (EMAC)'
    }
    answers.push(
      createAnswer(
        content.pages.monitoringConditions.questions.pilot.text,
        text,
        pilotPath.replace(':orderId', order.id),
        answerOpts,
      ),
    )
  }

  if (data.offenceType !== undefined && data.offenceType !== null && data.offenceType !== '') {
    const offenceTypePath = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.OFFENCE_TYPE
    const offenceTypeText =
      data.offenceType === 'Theft from a Motor Vehicle (excl. aggravated vehicle taking) - Triable either way (MOT)'
        ? 'Theft of a Motor Vehicle (excl. aggravated vehicle taking) - Triable either way (MOT)'
        : data.offenceType
    answers.push(
      createAnswer(
        content.pages.monitoringConditions.questions.offenceType.text,
        offenceTypeText,
        offenceTypePath.replace(':orderId', order.id),
        answerOpts,
      ),
    )
  }

  if (data.policeArea !== undefined && data.policeArea !== null && data.policeArea !== '') {
    const text = lookup(content.reference.policeAreas, data.policeArea)
    const policeAreaPath = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.POLICE_AREA
    answers.push(
      createAnswer(
        content.pages.monitoringConditions.questions.policeArea.text,
        text,
        policeAreaPath.replace(':orderId', order.id),
        answerOpts,
      ),
    )
  }

  if (data.prarr !== undefined && data.prarr !== null && data.prarr !== 'UNKNOWN') {
    const prarrPath = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PRARR
    answers.push(
      createAnswer(
        content.pages.monitoringConditions.questions.prarr.text,
        lookup(content.reference.yesNoUnknown, data.prarr),
        prarrPath.replace(':orderId', order.id),
        answerOpts,
      ),
    )
  }

  if (
    data.dapolMissedInError !== undefined &&
    data.dapolMissedInError !== null &&
    data.dapolMissedInError !== 'UNKNOWN'
  ) {
    const dapolMissedInErrorPath = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.DAPOL_MISSED_IN_ERROR
    answers.push(
      createAnswer(
        content.pages.monitoringConditions.questions.dapolMissedInError.text,
        lookup(content.reference.yesNoUnknown, data.dapolMissedInError),
        dapolMissedInErrorPath.replace(':orderId', order.id),
        answerOpts,
      ),
    )
  }

  return answers
}

const createViewModel = (order: Order, content: I18n, goToNextSectionNavigation: boolean) => {
  const ignoreActions = {
    ignoreActions: order.status !== 'IN_PROGRESS' || !order.isOwner,
  }

  return {
    aboutTheOrder: createAboutTheOrderAnswers(order, content, ignoreActions),
    submittedDate: order.fmsResultDate ? formatDateTime(order.fmsResultDate) : undefined,
    goToNextSectionNavigation,
  }
}

export default createViewModel
