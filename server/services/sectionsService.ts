import { Order, OrderStatusEnum, OrderTypeEnum } from '../models/Order'
import isVariationType from '../utils/order/isVariationType'
import { isStartDateInPast } from '../utils/order/orderStartDate'
import OrderChecklistService from './orderChecklistService'
import TaskListService, { canBeCompleted, Task } from './taskListService'
import hasOptionalVariationSectionIsHOCourt from '../utils/order/optionalVariationSections'
import { isNotNullOrEmptyString } from '../utils/values'
import getIneligibleMonitoringConditionsErrors from '../utils/order/ineligibleMonitoringConditions'
import { Cohort } from '../models/UserCohort'
import paths from '../constants/paths'

export const SECTIONS = {
  interestedParties: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
  aboutTheDeviceWearer: 'ABOUT_THE_DEVICE_WEARER',
  aboutTheOrder: 'ABOUT_THE_ORDER',
  riskInformation: 'RISK_INFORMATION',
  electronicMonitoringCondition: 'ELECTRONIC_MONITORING_CONDITIONS',
  additionalDocuments: 'ADDITIONAL_DOCUMENTS',
  variationDetails: 'ABOUT_THE_CHANGES_IN_THIS_VERSION_OF_THE_FORM',
} as const

export const OPTIONAL_VARIATION_SECTIONS: SectionName[] = ['RISK_INFORMATION', 'ADDITIONAL_DOCUMENTS']

export type SectionName = (typeof SECTIONS)[keyof typeof SECTIONS]

export type TaskSection = {
  name: SectionName
  completed: boolean
  path: string
  isReady: boolean
  checked: boolean
  hasProblem: boolean
}

export default class SectionService {
  constructor(
    private readonly taskListService: TaskListService,
    private readonly checkListService: OrderChecklistService,
  ) {}

  async checkBlankVariationOrNewOrder(order: Order, currentSection: SectionName): Promise<boolean> {
    const orderStatusValid = order.status === OrderStatusEnum.enum.IN_PROGRESS

    if (orderStatusValid && order.type === OrderTypeEnum.enum.REQUEST) {
      return true
    }

    const tasks = this.taskListService.getTasks(order)
    const sections = await this.getSectionsForOrder(order)

    const section = sections.findIndex(it => it.name === currentSection)
    const nextSection = sections[section + 1]

    const sectionTasks = tasks.filter(task => task.section === nextSection.name)
    const nextSectionCompleted = this.isSectionComplete(sectionTasks, order, nextSection.name)

    const isNewOrderOrVariation = isVariationType(order.type)

    return !nextSectionCompleted && orderStatusValid && isNewOrderOrVariation
  }

  async getSectionsForOrder(
    order: Order,
    version?: string,
    isNewOrderVariation?: boolean,
    cohort?: Cohort,
  ): Promise<TaskSection[]> {
    const sections = this.getRelevantSections(order, isNewOrderVariation)
    const tasks = this.taskListService.getTasks(order, cohort)

    const checkList = await this.checkListService.getChecklist(`${order.id}-${order.versionId}`)
    return sections.map(section => this.getDetailsForSection(section, tasks, order, checkList, version))
  }

  private getRelevantSections(order: Order, isNewOrderVariation?: boolean): SectionName[] {
    let sections: SectionName[] = [
      SECTIONS.aboutTheDeviceWearer,
      ...(this.shouldShowAboutTheOrder(order) ? [SECTIONS.aboutTheOrder] : []),
      SECTIONS.electronicMonitoringCondition,
      SECTIONS.riskInformation,
      SECTIONS.additionalDocuments,
    ]

    if (!isNewOrderVariation && this.shouldShowInterestedParties(order)) {
      sections = [SECTIONS.interestedParties, ...sections]
    }

    if (isVariationType(order.type)) {
      sections.push(SECTIONS.variationDetails)
    }

    return sections
  }

  private getDetailsForSection(
    sectionName: SectionName,
    tasks: Task[],
    order: Order,
    checkList: Record<string, boolean>,
    versionId?: string,
  ): TaskSection {
    const sectionTasks = tasks.filter(task => task.section === sectionName)

    const optionalVariationSection = this.isOptionalVariationSection(sectionName, order)
    const completed = this.isSectionComplete(sectionTasks, order, sectionName)

    if (sectionName === SECTIONS.aboutTheOrder && sectionTasks.length === 0) {
      return this.getEmptySectionDetails(sectionName, order, versionId)
    }

    let path: string

    const allTasksCompleted = sectionTasks.every(task => (canBeCompleted(task) ? task.completed : true))

    if (optionalVariationSection && !allTasksCompleted) {
      path = this.taskListService.getNextTaskPath(sectionTasks.slice(0, 1), order.id, versionId)
    } else if (completed) {
      path = this.taskListService.getCheckYourAnswersPathForSection(sectionTasks).replace(':orderId', order.id)
      if (versionId) {
        path = path.replace(`order/${order.id}`, `order/${order.id}/version/${versionId}`)
      }
    } else {
      path = this.taskListService.getNextTaskPath(sectionTasks, order.id, versionId)
    }

    const hasProblem =
      sectionName === SECTIONS.electronicMonitoringCondition &&
      getIneligibleMonitoringConditionsErrors(order).length > 0

    if (hasProblem && order.status === 'IN_PROGRESS') {
      path = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.TYPES_OF_MONITORING_NEEDED.replace(':orderId', order.id)
    }
    return {
      name: sectionName,
      completed,
      // About the order has no check your answers page yet, so it can't be explicitly checked
      checked: sectionName === SECTIONS.aboutTheOrder || checkList[sectionName],
      hasProblem,
      path,
      isReady: this.isSectionReady(sectionName, tasks, order),
    }
  }

  // Sections without tasks yet have nothing to complete or check, so they link back to the summary
  private getEmptySectionDetails(sectionName: SectionName, order: Order, versionId?: string): TaskSection {
    const summaryPath = versionId ? paths.ORDER.SUMMARY_VERSION : paths.ORDER.SUMMARY
    return {
      name: sectionName,
      completed: false,
      checked: true,
      hasProblem: false,
      path: summaryPath.replace(':orderId', order.id).replace(':versionId', versionId ?? ''),
      isReady: true,
    }
  }

  private isSectionComplete(tasks: Task[], order: Order, section: SectionName): boolean {
    if (this.isOptionalVariationSection(section, order)) {
      return true
    }

    const tasksCompleted = tasks.every(task => (canBeCompleted(task) ? task.completed : true))

    if (section === SECTIONS.electronicMonitoringCondition) {
      const anyConditionCompleted =
        order.monitoringConditionsAlcohol?.startDate !== undefined ||
        order.curfewConditions?.startDate !== undefined ||
        order.monitoringConditionsTrail?.startDate !== undefined ||
        (order.enforcementZoneConditions?.length ?? 0) !== 0 ||
        (order.mandatoryAttendanceConditions?.length ?? 0) !== 0
      return tasksCompleted && anyConditionCompleted
    }

    return tasksCompleted
  }

  private isOptionalVariationSection(section: SectionName, order: Order): boolean {
    return OPTIONAL_VARIATION_SECTIONS.includes(section) && hasOptionalVariationSectionIsHOCourt(order)
  }

  private isSectionReady(section: SectionName, tasks: Task[], order: Order): boolean {
    if (section === SECTIONS.electronicMonitoringCondition) {
      const deviceWearerTasks = tasks.filter(task => task.section === 'ABOUT_THE_DEVICE_WEARER')
      return this.isSectionComplete(deviceWearerTasks, order, SECTIONS.aboutTheDeviceWearer)
    }
    return true
  }

  private shouldShowAboutTheOrder(order: Order): boolean {
    const organisation = order.interestedParties?.notifyingOrganisation
    return organisation === 'PRISON' || organisation === 'PROBATION' || organisation === 'YOUTH_CUSTODY_SERVICE'
  }

  private shouldShowInterestedParties(order: Order): boolean {
    // Return early for disallowed organisation
    if (order.interestedParties?.notifyingOrganisation === 'HOME_OFFICE') {
      return false
    }

    // Non-variation types are always allowed
    if (!isVariationType(order.type)) {
      return true
    }

    // Allowed when submitted with required interested party info
    const hasInterestedPartyInfo =
      isNotNullOrEmptyString(order.interestedParties?.responsibleOfficerFirstName) ||
      isNotNullOrEmptyString(order.interestedParties?.responsibleOfficerName) ||
      isNotNullOrEmptyString(order.interestedParties?.responsibleOrganisation)

    if (order.status === 'SUBMITTED' && hasInterestedPartyInfo) {
      return true
    }

    // Past start date blocks the flow
    if (!isStartDateInPast(order)) {
      return true
    }

    return false
  }
}
