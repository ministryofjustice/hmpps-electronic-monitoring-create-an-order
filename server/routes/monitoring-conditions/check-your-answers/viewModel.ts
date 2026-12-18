import paths from '../../../constants/paths'
import { AddressType, AddressTypeEnum } from '../../../models/Address'
import { CurfewSchedule, CurfewTimetable } from '../../../models/CurfewTimetable'
import { Order } from '../../../models/Order'
import shouldShowCurfewDayOfRelease from '../../../utils/order/curfewDayOfReleaseEligibility'
import {
  createAddressAnswer,
  createDateAnswer,
  createTimeAnswer,
  createMultipleChoiceAnswer,
  createAnswer,
  AnswerOptions,
} from '../../../utils/views/checkYourAnswers'
import I18n from '../../../types/i18n'
import isOrderDataDictionarySameOrAbove from '../../../utils/order/dataDictionaryVersionComparer'
import { notifyingOrganisationCourts } from '../../../models/NotifyingOrganisation'
import { convertToTitleCase } from '../../../utils/strings'
import { createAddressPreview, lookup } from '../../../utils/views/displayHelpers'
import { formatDateTime, trimSeconds } from '../../../utils/dateTime'
import { isNotNullOrUndefined, isNullOrUndefined } from '../../../utils/values'

const createMonitoringOrderTypeDescriptionAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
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

  const monitoringTypesPath = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.TYPES_OF_MONITORING_NEEDED
  const typesSelected = []
  if (order.monitoringConditionsAlcohol?.startDate !== undefined) {
    typesSelected.push('Alcohol monitoring')
  }
  if (order.monitoringConditionsTrail?.startDate !== undefined) {
    typesSelected.push('Trail monitoring')
  }
  if (order.curfewConditions?.startDate !== undefined) {
    typesSelected.push('Curfew')
  }
  if (order.enforcementZoneConditions.some(it => it.zoneType !== 'RESTRICTION')) {
    typesSelected.push('Exclusion zone monitoring')
  }
  if (order.enforcementZoneConditions.some(it => it.zoneType === 'RESTRICTION')) {
    typesSelected.push('Restriction zone monitoring')
  }
  if (order.mandatoryAttendanceConditions.length !== 0) {
    typesSelected.push('Mandatory attendance monitoring')
  }
  answers.push(
    createMultipleChoiceAnswer(
      content.pages.monitoringConditions.questions.monitoringRequired.text,
      typesSelected,
      monitoringTypesPath.replace(':orderId', order.id),
      answerOpts,
    ),
  )

  return answers
}

const createInstallationAddressAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  if (
    !order.installationLocation ||
    order.installationLocation.location === 'PRIMARY' ||
    order.installationLocation.location === 'INSTALLATION_ALREADY_TAKEN_PLACE'
  ) {
    return []
  }
  const uri = getInstallationAddressLink(order)
  const installationAddress = order.addresses.find(
    ({ addressType }) => addressType === AddressTypeEnum.enum.INSTALLATION,
  )

  return [createAddressAnswer(content.pages.installationAddress.title, installationAddress, uri, answerOpts)]
}

const getInstallationAddressLink = (order: Order) => {
  if (order.installationLocation?.location === 'PRIMARY') {
    return paths.MONITORING_CONDITIONS.INSTALLATION_LOCATION.replace(':orderId', order.id)
  }
  return paths.POSTCODE_LOOKUP.FIND_ADDRESS.replace(':orderId', order.id).replace(':addressType', 'INSTALLATION')
}

const createSchedulePreview = (schedule: CurfewSchedule) =>
  `${convertToTitleCase(schedule.dayOfWeek)} - ${trimSeconds(schedule.startTime)}-${trimSeconds(schedule.endTime)}`

const groupTimetableByAddress = (timetable: CurfewTimetable) =>
  timetable.reduce(
    (acc, schedule) => {
      if (schedule.curfewAddress.includes('PRIMARY_ADDRESS')) {
        acc.PRIMARY.push(schedule)
      }
      if (schedule.curfewAddress.includes('SECONDARY_ADDRESS')) {
        acc.SECONDARY.push(schedule)
      }
      if (schedule.curfewAddress.includes('TERTIARY_ADDRESS')) {
        acc.TERTIARY.push(schedule)
      }
      return acc
    },
    {
      PRIMARY: [] as Array<CurfewSchedule>,
      SECONDARY: [] as Array<CurfewSchedule>,
      TERTIARY: [] as Array<CurfewSchedule>,
    } as Record<Partial<AddressType>, Array<CurfewSchedule>>,
  )

const createCurfewTimetableAnswers = (order: Order, answerOpts: AnswerOptions) => {
  const timetable = order.curfewTimeTable
  const uri = paths.MONITORING_CONDITIONS.CURFEW_TIMETABLE.replace(':orderId', order.id)
  if (order.curfewConditions?.startDate === undefined) {
    return []
  }

  if (isNullOrUndefined(timetable)) {
    return []
  }

  const groups = groupTimetableByAddress(timetable)
  const keys = Object.keys(groups) as Array<keyof typeof groups>

  const result = keys
    .filter(group => groups[group].length > 0)
    .map(group => {
      const address = order.addresses.find(({ addressType }) => addressType === group)
      const preview = isNullOrUndefined(address)
        ? `${convertToTitleCase(group)} address`
        : createAddressPreview(address)

      return createMultipleChoiceAnswer(preview, groups[group].map(createSchedulePreview), uri, answerOpts)
    })

  return result
}

const createCurfewReleaseDateAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  const releaseDateUri = paths.MONITORING_CONDITIONS.CURFEW_RELEASE_DATE.replace(':orderId', order.id)
  const { questions } = content.pages.curfewReleaseDate

  if (!order.curfewConditions?.startDate || !shouldShowCurfewDayOfRelease(order)) {
    return []
  }

  return [
    createAnswer(
      questions.startTime.text,
      trimSeconds(order.curfewReleaseDateConditions?.startTime),
      releaseDateUri,
      answerOpts,
    ),
    createAnswer(
      questions.endTime.text,
      trimSeconds(order.curfewReleaseDateConditions?.endTime),
      releaseDateUri,
      answerOpts,
    ),
  ]
}

const createCurfewAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  const conditionsUri = paths.MONITORING_CONDITIONS.CURFEW_CONDITIONS.replace(':orderId', order.id)
  const curfewAdditionalDetailsUri = paths.MONITORING_CONDITIONS.CURFEW_ADDITIONAL_DETAILS.replace(':orderId', order.id)
  const { questions } = content.pages.curfewConditions
  const curfewAdditionalDetailsQuestions = content.pages.curfewAdditionalDetails.questions
  if (order.curfewConditions?.startDate === undefined) {
    return []
  }
  const answers = [
    createDateAnswer(questions.startDate.text, order.curfewConditions?.startDate, conditionsUri, answerOpts),
  ]

  if (order.curfewConditions.endDate) {
    answers.push(createDateAnswer(questions.endDate.text, order.curfewConditions?.endDate, conditionsUri, answerOpts))
  }

  if (isOrderDataDictionarySameOrAbove('DDV5', order)) {
    const curfewAdditionalDetails = order.curfewConditions?.curfewAdditionalDetails
    if (curfewAdditionalDetails !== null && curfewAdditionalDetails.length > 0) {
      answers.push(
        createAnswer(
          curfewAdditionalDetailsQuestions.provideDetails.text,
          order.curfewConditions?.curfewAdditionalDetails,
          curfewAdditionalDetailsUri,
          answerOpts,
        ),
      )
    } else {
      answers.push(
        createAnswer(
          curfewAdditionalDetailsQuestions.provideDetails.text,
          'No',
          curfewAdditionalDetailsUri,
          answerOpts,
        ),
      )
    }
  }

  return answers
}

const createExclusionZoneAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  const uri = paths.MONITORING_CONDITIONS.ZONE_ADD_TO_LIST.replace(':orderId', order.id)
  const { questions } = content.pages.exclusionZone

  if (order.enforcementZoneConditions.length === 0) {
    return []
  }

  return order.enforcementZoneConditions
    .sort((a, b) => ((a.zoneId || 0) > (b.zoneId || 0) ? 1 : -1))
    .filter(it => it.zoneType === 'EXCLUSION')
    .map(enforcementZone => {
      let fileName = 'No file selected'
      let filenameAnswerOpts = answerOpts
      if (enforcementZone.fileName) {
        if (enforcementZone.fileSource === 'CVL') {
          fileName = `<a href="/order/${order.id}/attachments/download/${enforcementZone.zoneId}/${enforcementZone.fileName}">${enforcementZone.fileName}</a>`
        }
        filenameAnswerOpts.valueType = 'html'
      }
      const zoneId = enforcementZone.zoneId || 0
      const zoneUri = uri ? uri.replace(':zoneId', zoneId.toString()).replace(':zoneType', 'exclusion') : ''
      const items = [createDateAnswer(questions.startDate.text, enforcementZone.startDate, zoneUri, answerOpts)]
      if (enforcementZone.endDate) {
        items.push(createDateAnswer(questions.endDate.text, enforcementZone.endDate, zoneUri, answerOpts))
      }
      items.push(createAnswer(questions.description.text, enforcementZone.description, zoneUri, answerOpts))
      items.push(createAnswer(questions.duration.text, enforcementZone.duration, zoneUri, answerOpts))
      items.push(createAnswer(questions.file.text, fileName, zoneUri, filenameAnswerOpts))
      if (enforcementZone.name) {
        items.push(createAnswer(questions.name.text, enforcementZone.name, zoneUri, answerOpts))
      }
      return { item: items, zoneId: enforcementZone.zoneId }
    })
}

const createRestrictionZoneAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  const uri = paths.MONITORING_CONDITIONS.ZONE_ADD_TO_LIST.replace(':orderId', order.id)
  const { questions } = content.pages.restrictionZone

  if (order.enforcementZoneConditions.length === 0) {
    return []
  }

  return order.enforcementZoneConditions
    .sort((a, b) => ((a.zoneId || 0) > (b.zoneId || 0) ? 1 : -1))
    .filter(it => it.zoneType === 'RESTRICTION')
    .map(enforcementZone => {
      let fileName = enforcementZone.fileName || 'No file selected'
      let filenameAnswerOpts = answerOpts
      if (enforcementZone.fileName) {
        if (enforcementZone.fileSource === 'CVL') {
          fileName = `<a href="/order/${order.id}/attachments/download/${enforcementZone.zoneId}/${enforcementZone.fileName}">${enforcementZone.fileName}</a>`
        }
        filenameAnswerOpts.valueType = 'html'
      }
      const zoneId = enforcementZone.zoneId || 0
      const zoneUri = uri ? uri.replace(':zoneId', zoneId.toString()).replace(':zoneType', 'restriction') : ''
      const items = [createDateAnswer(questions.startDate.text, enforcementZone.startDate, zoneUri, answerOpts)]
      if (enforcementZone.endDate) {
        items.push(createDateAnswer(questions.endDate.text, enforcementZone.endDate, zoneUri, answerOpts))
      }
      items.push(createAnswer(questions.description.text, enforcementZone.description, zoneUri, answerOpts))
      items.push(createAnswer(questions.duration.text, enforcementZone.duration, zoneUri, answerOpts))
      items.push(createAnswer(questions.file.text, fileName, zoneUri, answerOpts))
      if (enforcementZone.name) {
        items.push(createAnswer(questions.name.text, enforcementZone.name, zoneUri, answerOpts))
      }
      return { item: items, zoneId: enforcementZone.zoneId }
    })
}

const createTrailAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  const uri = paths.MONITORING_CONDITIONS.TRAIL.replace(':orderId', order.id)
  const { questions } = content.pages.trailMonitoring

  if (order.monitoringConditionsTrail?.startDate === undefined) {
    return []
  }

  const answers = [
    createDateAnswer(questions.startDate.text, order.monitoringConditionsTrail?.startDate, uri, answerOpts),
  ]

  if (order.interestedParties?.notifyingOrganisation !== 'HOME_OFFICE') {
    answers.push(createDateAnswer(questions.endDate.text, order.monitoringConditionsTrail?.endDate, uri, answerOpts))
  }

  if (order.interestedParties?.notifyingOrganisation === 'HOME_OFFICE') {
    const deviceType = lookup(content.reference.deviceTypes, order.monitoringConditionsTrail?.deviceType)
    answers.push(createAnswer(questions.deviceType.text, deviceType, uri, answerOpts))
  }

  return answers
}

const createAttendanceAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  if (order.mandatoryAttendanceConditions.length === 0) {
    return []
  }

  return order.mandatoryAttendanceConditions.sort().map(attendance => {
    const uri = paths.MONITORING_CONDITIONS.ATTENDANCE_ITEM_ADD_TO_LIST.replace(`:orderId`, order.id).replace(
      `:conditionId`,
      attendance.id!,
    )
    const { questions } = content.pages.attendance

    return [
      createDateAnswer(questions.startDate.text, attendance.startDate, uri, answerOpts),
      createDateAnswer(questions.endDate.text, attendance.endDate, uri, answerOpts),
      createAnswer(questions.purpose.text, attendance.purpose, uri, answerOpts),
      createAnswer(questions.appointmentDay.text, attendance.appointmentDay, uri, answerOpts),
      createAnswer(questions.startTime.text, trimSeconds(attendance.startTime), uri, answerOpts),
      createAnswer(questions.endTime.text, trimSeconds(attendance.endTime), uri, answerOpts),
      createAddressAnswer(
        questions.address.text,
        {
          addressLine1: attendance.addressLine1 || '',
          addressLine2: attendance.addressLine2 || '',
          addressLine3: attendance.addressLine3 || '',
          addressLine4: attendance.addressLine4 || '',
          postcode: attendance.postcode || '',
        },
        uri,
        answerOpts,
      ),
    ]
  })
}

const createAlcoholAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  const uri = paths.MONITORING_CONDITIONS.ALCOHOL.replace(':orderId', order.id)
  const monitoringType = lookup(
    content.reference.alcoholMonitoringTypes,
    order.monitoringConditionsAlcohol?.monitoringType,
  )
  const { questions } = content.pages.alcohol

  if (order.monitoringConditionsAlcohol?.startDate == null) {
    return []
  }

  if (
    isNotNullOrUndefined(order.interestedParties?.notifyingOrganisation) &&
    (notifyingOrganisationCourts as readonly string[]).includes(order.interestedParties?.notifyingOrganisation)
  ) {
    return [
      createDateAnswer(questions.startDate.text, order.monitoringConditionsAlcohol?.startDate, uri, answerOpts),
      createDateAnswer(questions.endDate.text, order.monitoringConditionsAlcohol?.endDate, uri, answerOpts),
    ]
  }

  return [
    createAnswer(questions.monitoringType.text, monitoringType, uri, answerOpts),
    createDateAnswer(questions.startDate.text, order.monitoringConditionsAlcohol?.startDate, uri, answerOpts),
    createDateAnswer(questions.endDate.text, order.monitoringConditionsAlcohol?.endDate, uri, answerOpts),
  ]
}

const createInstallationLocationAnswers = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  const uri = paths.MONITORING_CONDITIONS.INSTALLATION_LOCATION.replace(':orderId', order.id)

  const { questions } = content.pages.installationLocation

  if (!order.installationLocation) {
    return []
  }
  return [
    order.installationLocation?.location === 'PRIMARY'
      ? createAddressAnswer(
          questions.location.text,
          order.addresses.find(({ addressType }) => addressType === order.installationLocation?.location),
          uri,
          answerOpts,
        )
      : createAnswer(
          questions.location.text,
          lookup(content.reference.installationLocations, order.installationLocation?.location),
          uri,
          answerOpts,
        ),
  ]
}

const createInstallationAppointmentAnswer = (order: Order, content: I18n, answerOpts: AnswerOptions) => {
  const uri = paths.MONITORING_CONDITIONS.INSTALLATION_APPOINTMENT.replace(':orderId', order.id)

  const { questions } = content.pages.installationAppointment

  const isHomeOffice = order.interestedParties?.notifyingOrganisation === 'HOME_OFFICE'
  const location = order.installationLocation?.location

  if (!order.installationAppointment || (location === 'PRIMARY' && !isHomeOffice)) {
    return []
  }

  const showAppointmentTimeDetails = location === 'PRIMARY' || location === 'INSTALLATION'

  const appointmentTimeText =
    isHomeOffice && showAppointmentTimeDetails
      ? questions.preferredAppointmentTime.text
      : questions.appointmentTime.text

  const placeName = order.installationAppointment?.placeName
  const placeNameText =
    location === 'PRISON' ? lookup(content.reference.prisons, placeName, placeName ?? '') : placeName

  const answers = [
    createAnswer(questions.placeName.text, placeNameText, uri, answerOpts),
    createDateAnswer(questions.appointmentDate.text, order.installationAppointment?.appointmentDate, uri, answerOpts),
    createTimeAnswer(appointmentTimeText, order.installationAppointment?.appointmentDate, uri, answerOpts),
  ]
  if (showAppointmentTimeDetails) {
    answers.push(
      createAnswer(
        questions.appointmentTimeDetails.text,
        order.installationAppointment.appointmentTimeDetails,
        uri,
        answerOpts,
      ),
    )
  }
  return answers
}

const createViewModel = (order: Order, content: I18n, goToNextSectionNavigation: boolean) => {
  const ignoreActions = {
    ignoreActions: order.status === 'SUBMITTED' || order.status === 'ERROR' || !order.isOwner,
  }
  return {
    monitoringConditions: createMonitoringOrderTypeDescriptionAnswers(order, content, ignoreActions),
    curfew: createCurfewAnswers(order, content, ignoreActions),
    curfewReleaseDate: createCurfewReleaseDateAnswers(order, content, ignoreActions),
    curfewTimetable: createCurfewTimetableAnswers(order, ignoreActions),
    exclusionZone: createExclusionZoneAnswers(order, content, ignoreActions),
    restrictionZone: createRestrictionZoneAnswers(order, content, ignoreActions),
    trail: createTrailAnswers(order, content, ignoreActions),
    attendance: createAttendanceAnswers(order, content, ignoreActions),
    alcohol: createAlcoholAnswers(order, content, ignoreActions),
    installationLocation: createInstallationLocationAnswers(order, content, ignoreActions),
    submittedDate: order.fmsResultDate ? formatDateTime(order.fmsResultDate) : undefined,
    installationAddress: createInstallationAddressAnswers(order, content, ignoreActions),
    installationAppointment: createInstallationAppointmentAnswer(order, content, ignoreActions),
    goToNextSectionNavigation,
  }
}

export default createViewModel
