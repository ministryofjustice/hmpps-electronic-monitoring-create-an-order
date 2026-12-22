import paths from '../constants/paths'
import { Order } from '../models/Order'
import TaskListService, { Task } from './taskListService'
import SectionService, { SectionName, TaskSection } from './sectionsService'
import OrderChecklistService from './orderChecklistService'
import OrderChecklistModel from '../models/OrderChecklist'
import FeatureFlags from '../utils/featureFlags'

const containsSection = (sections: TaskSection[], name: SectionName) => {
  expect(sections.find(section => section.name === name) !== undefined).toBe(true)
}

const containsSections = (sections: TaskSection[], names: SectionName[]) => {
  names.forEach(name => containsSection(sections, name))
}

describe('task list service', () => {
  const mockTaskListService = {
    getTasks: jest.fn(),
    getCheckYourAnswersPathForSection: jest.fn(),
    getNextTaskPath: jest.fn(),
  } as unknown as jest.Mocked<TaskListService>

  const mockCheckListService = {
    getChecklist: jest.fn(),
  } as unknown as jest.Mocked<OrderChecklistService>

  beforeEach(() => {
    mockTaskListService.getTasks.mockReturnValue([])
    mockTaskListService.getCheckYourAnswersPathForSection.mockReturnValue('')
    mockTaskListService.getNextTaskPath.mockReturnValue('')

    mockCheckListService.getChecklist.mockResolvedValue(OrderChecklistModel.parse({}))

    const mockGet = jest.fn(() => true)
    const mockGetValue = jest.fn(() => '')
    jest.spyOn(FeatureFlags, 'getInstance').mockReturnValue({
      get: mockGet,
      getValue: mockGetValue,
    } as never)
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  const service = new SectionService(mockTaskListService, mockCheckListService)

  describe('get section list', () => {
    it('the notifying organisation is home office', async () => {
      const order: Order = {
        interestedParties: { notifyingOrganisation: 'HOME_OFFICE' },
        monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
      } as Order

      const sections = await service.getSectionsForOrder(order)

      expect(sections).toHaveLength(4)
      containsSections(sections, [
        'ABOUT_THE_DEVICE_WEARER',
        'RISK_INFORMATION',
        'ELECTRONIC_MONITORING_CONDITIONS',
        'ADDITIONAL_DOCUMENTS',
      ])
    })

    it('flags the electronic monitoring section when conditions are ineligible', async () => {
      const order = {
        deviceWearer: { noFixedAbode: true },
        interestedParties: { notifyingOrganisation: 'PRISON' },
        monitoringConditionsTrail: { startDate: '2040-01-01' },
        monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
      } as unknown as Order

      const sections = await service.getSectionsForOrder(order)

      expect(sections.filter(section => section.hasProblem).map(section => section.name)).toEqual([
        'ELECTRONIC_MONITORING_CONDITIONS',
      ])
    })

    it('does not flag any section for a valid order', async () => {
      const order = {
        deviceWearer: { noFixedAbode: false },
        interestedParties: { notifyingOrganisation: 'PRISON' },
        monitoringConditionsTrail: { startDate: '2040-01-01' },
        monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
      } as unknown as Order

      const sections = await service.getSectionsForOrder(order)

      expect(sections.some(section => section.hasProblem)).toBe(false)
    })

    it('lists electronic monitoring conditions above risk information', async () => {
      const order: Order = {
        interestedParties: { notifyingOrganisation: 'HOME_OFFICE' },
        monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
      } as Order

      const sections = await service.getSectionsForOrder(order)

      expect(sections.map(section => section.name)).toEqual([
        'ABOUT_THE_DEVICE_WEARER',
        'ELECTRONIC_MONITORING_CONDITIONS',
        'RISK_INFORMATION',
        'ADDITIONAL_DOCUMENTS',
      ])
    })

    it('the notifying organisation is not home office', async () => {
      const order: Order = {
        interestedParties: { notifyingOrganisation: 'PRISON' },
        monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
      } as Order

      const sections = await service.getSectionsForOrder(order)

      expect(sections).toHaveLength(6)
      containsSections(sections, [
        'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        'ABOUT_THE_DEVICE_WEARER',
        'ABOUT_THE_ORDER',
        'RISK_INFORMATION',
        'ELECTRONIC_MONITORING_CONDITIONS',
        'ADDITIONAL_DOCUMENTS',
      ])
    })

    it.each(['PRISON', 'PROBATION', 'YOUTH_CUSTODY_SERVICE'])(
      'shows about the order after the device wearer when the notifying organisation is %s',
      async notifyingOrganisation => {
        const order = { id: 'order-1', interestedParties: { notifyingOrganisation } } as Order

        const sections = await service.getSectionsForOrder(order)

        const names = sections.map(section => section.name)
        expect(names.indexOf('ABOUT_THE_ORDER')).toBe(names.indexOf('ABOUT_THE_DEVICE_WEARER') + 1)
      },
    )

    it.each(['HOME_OFFICE', 'YOUTH_JUSTICE_SERVICE', 'CIVIL_COUNTY_COURT', undefined])(
      'does not show about the order when the notifying organisation is %s',
      async notifyingOrganisation => {
        const order = { id: 'order-1', interestedParties: { notifyingOrganisation } } as Order

        const sections = await service.getSectionsForOrder(order)

        expect(sections.map(section => section.name)).not.toContain('ABOUT_THE_ORDER')
      },
    )

    it('about the order is treated as checked and links to its task when incomplete', async () => {
      const order = { id: 'order-1', interestedParties: { notifyingOrganisation: 'PRISON' } } as Order
      mockTaskListService.getTasks.mockReturnValue([
        {
          section: 'ABOUT_THE_ORDER',
          name: 'MONITORING_CONDITIONS',
          path: paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.ORDER_TYPE,
          state: 'REQUIRED',
          completed: false,
        },
      ])

      const sections = await service.getSectionsForOrder(order)
      const section = sections.find(it => it.name === 'ABOUT_THE_ORDER')

      expect(section?.completed).toBe(false)
      expect(section?.checked).toBe(true)
    })

    it('about the order has no tasks so is complete and links to the order summary', async () => {
      const order = { id: 'order-1', interestedParties: { notifyingOrganisation: 'PRISON' } } as Order

      const sections = await service.getSectionsForOrder(order)
      const section = sections.find(it => it.name === 'ABOUT_THE_ORDER')

      expect(section).toEqual({
        name: 'ABOUT_THE_ORDER',
        completed: false,
        checked: true,
        hasProblem: false,
        isReady: true,
        path: paths.ORDER.SUMMARY.replace(':orderId', 'order-1'),
      })
    })

    it('about the order links to the versioned order summary', async () => {
      const order = { id: 'order-1', interestedParties: { notifyingOrganisation: 'PRISON' } } as Order

      const sections = await service.getSectionsForOrder(order, 'v-1')

      expect(sections.find(it => it.name === 'ABOUT_THE_ORDER')?.path).toBe(
        paths.ORDER.SUMMARY_VERSION.replace(':orderId', 'order-1').replace(':versionId', 'v-1'),
      )
    })

    it('the start date is in the future', async () => {
      const order: Order = { monitoringConditions: { startDate: new Date(2040, 0).toISOString() } } as Order

      const sections = await service.getSectionsForOrder(order)

      expect(sections).toHaveLength(5)
      containsSections(sections, [
        'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        'ABOUT_THE_DEVICE_WEARER',
        'RISK_INFORMATION',
        'ELECTRONIC_MONITORING_CONDITIONS',
        'ADDITIONAL_DOCUMENTS',
      ])
    })

    it('the start date is in the past and the order is a variation', async () => {
      const order: Order = {
        type: 'VARIATION',
        monitoringConditions: { startDate: new Date(2000, 0).toISOString() },
        interestedParties: {
          responsibleOrganisation: 'PROBATION',
          responsibleOfficerFirstName: 'James',
        },
      } as Order

      const sections = await service.getSectionsForOrder(order)

      expect(sections).toHaveLength(5)
      containsSections(sections, [
        'ABOUT_THE_DEVICE_WEARER',
        'RISK_INFORMATION',
        'ELECTRONIC_MONITORING_CONDITIONS',
        'ADDITIONAL_DOCUMENTS',
        'ABOUT_THE_CHANGES_IN_THIS_VERSION_OF_THE_FORM',
      ])
    })

    it('the start date is in the past and the order is submitted', async () => {
      const order: Order = {
        status: 'SUBMITTED',
        type: 'VARIATION',
        monitoringConditions: { startDate: new Date(2000, 0).toISOString() },
        interestedParties: {
          responsibleOrganisation: 'PROBATION',
          responsibleOfficerFirstName: 'James',
        },
      } as Order

      const sections = await service.getSectionsForOrder(order)

      expect(sections).toHaveLength(6)
      containsSections(sections, [
        'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        'ABOUT_THE_DEVICE_WEARER',
        'RISK_INFORMATION',
        'ELECTRONIC_MONITORING_CONDITIONS',
        'ADDITIONAL_DOCUMENTS',
        'ABOUT_THE_CHANGES_IN_THIS_VERSION_OF_THE_FORM',
      ])
    })

    describe('section information', () => {
      let order: Order
      beforeEach(() => {
        order = {
          interestedParties: { notifyingOrganisation: 'PRISON' },
          monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
        } as Order
      })

      it('returns section information given task list', async () => {
        const taskOne: Task = {
          section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
          name: 'INTERESTED_PARTIES',
          path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
          state: 'REQUIRED',
          completed: true,
        }

        mockTaskListService.getTasks.mockReturnValue([taskOne])

        const sections = await service.getSectionsForOrder(order)

        const firstSection = sections[0]

        expect(firstSection.completed).toBe(true)
        expect(firstSection.path).toBeDefined()
        expect(firstSection.isReady).toBe(true)
      })

      it('complete section, get cya path', async () => {
        const taskOne: Task = {
          section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
          name: 'INTERESTED_PARTIES',
          path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
          state: 'REQUIRED',
          completed: true,
        }

        mockTaskListService.getTasks.mockReturnValue([taskOne])
        mockTaskListService.getCheckYourAnswersPathForSection.mockReturnValue('mockCYAPath')

        const sections = await service.getSectionsForOrder(order)

        const interestedPartiesSection = sections.find(
          section => section.name === 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        )!

        expect(interestedPartiesSection.path).toBe('mockCYAPath')
      })

      it('if order is not in progress, get cya path', async () => {
        const taskOne: Task = {
          section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
          name: 'INTERESTED_PARTIES',
          path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
          state: 'REQUIRED',
          completed: false,
        }

        mockTaskListService.getTasks.mockReturnValue([taskOne])
        mockTaskListService.getCheckYourAnswersPathForSection.mockReturnValue('mockCYAPath')
        mockTaskListService.getNextTaskPath.mockReturnValue('mockPath')

        order.status = 'SUBMITTED'
        const sections = await service.getSectionsForOrder(order)

        const interestedPartiesSection = sections.find(
          section => section.name === 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        )!

        expect(interestedPartiesSection.path).toBe('mockPath')
      })
      it('section is complete when all tasks are', async () => {
        const tasks: Task[] = []
        tasks.push({
          section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
          name: 'INTERESTED_PARTIES',
          path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
          state: 'REQUIRED',
          completed: true,
        })

        mockTaskListService.getTasks.mockReturnValue(tasks)

        const sections = await service.getSectionsForOrder(order)

        const interestedPartiesSection = sections.find(
          section => section.name === 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        )!
        expect(interestedPartiesSection.completed).toBe(true)
      })

      it('section is not complete when a task is not', async () => {
        const tasks: Task[] = []
        tasks.push({
          section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
          name: 'INTERESTED_PARTIES',
          path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
          state: 'REQUIRED',
          completed: false,
        })
        tasks.push({
          section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
          name: 'INTERESTED_PARTIES',
          path: paths.INTEREST_PARTIES.RESPONSIBLE_ORGANISATION,
          state: 'REQUIRED',
          completed: true,
        })

        mockTaskListService.getTasks.mockReturnValue(tasks)

        const sections = await service.getSectionsForOrder(order)

        const interestedPartiesSection = sections.find(
          section => section.name === 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        )!

        expect(interestedPartiesSection.completed).toBe(false)
      })

      it('section is complete when all tasks cannot be completed', async () => {
        const tasks: Task[] = [
          {
            section: 'ABOUT_THE_DEVICE_WEARER',
            name: 'DEVICE_WEARER',
            path: '',
            state: 'NOT_REQUIRED',
            completed: false,
          },
        ]
        mockTaskListService.getTasks.mockReturnValue(tasks)

        order = { monitoringConditions: { startDate: new Date(2040, 0).toISOString() } } as Order

        const sections = await service.getSectionsForOrder(order)
        const deviceWearerSection = sections.find(sec => sec.name === 'ABOUT_THE_DEVICE_WEARER')!
        expect(deviceWearerSection.completed).toBe(true)
      })

      it('electronic monitoring section affect completion state based on order', async () => {
        const tasks: Task[] = []
        tasks.push({
          section: 'ELECTRONIC_MONITORING_CONDITIONS',
          name: 'INTERESTED_PARTIES',
          path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
          state: 'REQUIRED',
          completed: true,
        })

        order = {
          interestedParties: { notifyingOrganisation: 'PRISON' },
          monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
          enforcementZoneConditions: [],
          mandatoryAttendanceConditions: [],
        } as unknown as Order

        mockTaskListService.getTasks.mockReturnValue(tasks)

        const sections = await service.getSectionsForOrder(order)

        const matchedSection = sections.find(section => section.name === 'ELECTRONIC_MONITORING_CONDITIONS')!

        expect(matchedSection.completed).toBe(false)
      })

      it('electronic monitoring section is not ready if device wearer section not complete', async () => {
        const tasks: Task[] = [
          {
            section: 'ABOUT_THE_DEVICE_WEARER',
            name: 'DEVICE_WEARER',
            path: '',
            state: 'REQUIRED',
            completed: false,
          },
          {
            section: 'ELECTRONIC_MONITORING_CONDITIONS',
            name: 'INTERESTED_PARTIES',
            path: '',
            state: 'REQUIRED',
            completed: false,
          },
        ]
        mockTaskListService.getTasks.mockReturnValue(tasks)

        const sections = await service.getSectionsForOrder(order)
        const emSection = sections.find(sec => sec.name === 'ELECTRONIC_MONITORING_CONDITIONS')!
        expect(emSection.isReady).toBe(false)
      })

      it('cohort home office, mark risk info and additional docs as optional', async () => {
        order = {
          type: 'REINSTALL_DEVICE',
          interestedParties: { notifyingOrganisation: 'HOME_OFFICE' },
          monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
        } as Order

        const tasks: Task[] = []

        tasks.push({
          section: 'RISK_INFORMATION',
          name: 'DETAILS_OF_INSTALLATION',
          path: paths.INSTALLATION_AND_RISK.DETAILS_OF_INSTALLATION,
          state: 'OPTIONAL',
          completed: false,
        })

        tasks.push({
          section: 'RISK_INFORMATION',
          name: 'IS_MAPPA',
          path: '',
          state: 'OPTIONAL',
          completed: false,
        })

        tasks.push({
          section: 'RISK_INFORMATION',
          name: 'MAPPA',
          path: '',
          state: 'OPTIONAL',
          completed: false,
        })

        tasks.push({
          section: 'ADDITIONAL_DOCUMENTS',
          name: 'ATTACHMENTS_HAVE_PHOTO',
          path: paths.ATTACHMENT.HAVE_PHOTO,
          state: 'OPTIONAL',
          completed: false,
        })

        tasks.push({
          section: 'ADDITIONAL_DOCUMENTS',
          name: 'PHOTO_ATTACHMENT',
          path: paths.ATTACHMENT.FILE_VIEW.replace(':fileType(photo_Id|licence)', 'photo_Id'),
          state: 'CANT_BE_STARTED',
          completed: false,
        })

        mockTaskListService.getTasks.mockReturnValue(tasks)
        mockTaskListService.getNextTaskPath.mockImplementation(sectionTasks => sectionTasks[0]?.path ?? '')

        const sections = await service.getSectionsForOrder(order)

        const riskInformationSection = sections.find(section => section.name === 'RISK_INFORMATION')!
        const additionalDocumentsSection = sections.find(section => section.name === 'ADDITIONAL_DOCUMENTS')!

        expect(riskInformationSection.completed).toBe(true)
        expect(additionalDocumentsSection.completed).toBe(true)
        expect(riskInformationSection.path).toBe(paths.INSTALLATION_AND_RISK.DETAILS_OF_INSTALLATION)
        expect(additionalDocumentsSection.path).toBe(paths.ATTACHMENT.HAVE_PHOTO)
      })

      it('court cohort links optional additional documents to the photo question', async () => {
        order = {
          type: 'REINSTALL_DEVICE',
          interestedParties: { notifyingOrganisation: 'CIVIL_COUNTY_COURT' },
          monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
        } as Order

        const tasks: Task[] = []

        tasks.push({
          section: 'RISK_INFORMATION',
          name: 'DETAILS_OF_INSTALLATION',
          path: paths.INSTALLATION_AND_RISK.DETAILS_OF_INSTALLATION,
          state: 'OPTIONAL',
          completed: false,
        })

        tasks.push({
          section: 'ADDITIONAL_DOCUMENTS',
          name: 'ATTACHMENTS_HAVE_PHOTO',
          path: paths.ATTACHMENT.HAVE_PHOTO,
          state: 'OPTIONAL',
          completed: false,
        })

        tasks.push({
          section: 'ADDITIONAL_DOCUMENTS',
          name: 'PHOTO_ATTACHMENT',
          path: paths.ATTACHMENT.FILE_VIEW.replace(':fileType(photo_Id|licence)', 'photo_Id'),
          state: 'CANT_BE_STARTED',
          completed: false,
        })

        mockTaskListService.getTasks.mockReturnValue(tasks)
        mockTaskListService.getNextTaskPath.mockImplementation(sectionTasks => sectionTasks[0]?.path ?? '')

        const sections = await service.getSectionsForOrder(order)

        const riskInformationSection = sections.find(section => section.name === 'RISK_INFORMATION')!
        const additionalDocumentsSection = sections.find(section => section.name === 'ADDITIONAL_DOCUMENTS')!

        expect(riskInformationSection.completed).toBe(true)
        expect(additionalDocumentsSection.completed).toBe(true)
        expect(riskInformationSection.path).toBe(paths.INSTALLATION_AND_RISK.DETAILS_OF_INSTALLATION)
        expect(additionalDocumentsSection.path).toBe(paths.ATTACHMENT.HAVE_PHOTO)
      })

      it('links an empty optional risk information section to its first question, not CYA', async () => {
        order = {
          type: 'REINSTALL_DEVICE',
          interestedParties: { notifyingOrganisation: 'HOME_OFFICE' },
          monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
        } as Order
        const tasks: Task[] = [
          {
            section: 'RISK_INFORMATION',
            name: 'DETAILS_OF_INSTALLATION',
            path: '',
            state: 'OPTIONAL',
            completed: false,
          },
          {
            section: 'RISK_INFORMATION',
            name: 'IS_MAPPA',
            path: '',
            state: 'OPTIONAL',
            completed: false,
          },
          {
            section: 'RISK_INFORMATION',
            name: 'MAPPA',
            path: '',
            state: 'OPTIONAL',
            completed: false,
          },
        ]

        mockTaskListService.getTasks.mockReturnValue(tasks)
        mockTaskListService.getNextTaskPath.mockImplementation(sectionTasks =>
          sectionTasks.some(task => task.section === 'RISK_INFORMATION')
            ? paths.INSTALLATION_AND_RISK.DETAILS_OF_INSTALLATION
            : '',
        )
        mockTaskListService.getCheckYourAnswersPathForSection.mockReturnValue('mockCYAPath')

        const sections = await service.getSectionsForOrder(order)

        const riskInformationSection = sections.find(section => section.name === 'RISK_INFORMATION')!

        expect(riskInformationSection.path).toBe(paths.INSTALLATION_AND_RISK.DETAILS_OF_INSTALLATION)
      })

      it('links a fully completed optional risk information section to CYA', async () => {
        order = {
          type: 'REINSTALL_DEVICE',
          interestedParties: { notifyingOrganisation: 'HOME_OFFICE' },
          monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
        } as Order

        const tasks: Task[] = [
          {
            section: 'RISK_INFORMATION',
            name: 'DETAILS_OF_INSTALLATION',
            path: paths.INSTALLATION_AND_RISK.DETAILS_OF_INSTALLATION,
            state: 'OPTIONAL',
            completed: true,
          },
          {
            section: 'RISK_INFORMATION',
            name: 'IS_MAPPA',
            path: 'second-question',
            state: 'OPTIONAL',
            completed: true,
          },
        ]
        mockTaskListService.getTasks.mockReturnValue(tasks)
        mockTaskListService.getNextTaskPath.mockImplementation(sectionTasks => sectionTasks[0]?.path ?? '')
        mockTaskListService.getCheckYourAnswersPathForSection.mockReturnValue('mockCYAPath')

        const sections = await service.getSectionsForOrder(order)

        const risk = sections.find(sec => sec.name === 'RISK_INFORMATION')!
        expect(risk.completed).toBe(true)
        expect(risk.path).toBe('mockCYAPath')
      })

      it('links an empty optional additional documents section to its first question, not CYA', async () => {
        order = {
          type: 'REINSTALL_DEVICE',
          interestedParties: { notifyingOrganisation: 'HOME_OFFICE' },
          monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
        } as Order
        const tasks: Task[] = [
          {
            section: 'ADDITIONAL_DOCUMENTS',
            name: 'ATTACHMENTS_HAVE_PHOTO',
            path: paths.ATTACHMENT.HAVE_PHOTO,
            state: 'REQUIRED',
            completed: false,
          },
        ]
        mockTaskListService.getTasks.mockReturnValue(tasks)
        mockTaskListService.getNextTaskPath.mockImplementation(sectionTasks =>
          sectionTasks.some(task => task.section === 'ADDITIONAL_DOCUMENTS') ? paths.ATTACHMENT.HAVE_PHOTO : '',
        )
        mockTaskListService.getCheckYourAnswersPathForSection.mockReturnValue('mockCYAPath')

        const sections = await service.getSectionsForOrder(order)

        const documents = sections.find(sec => sec.name === 'ADDITIONAL_DOCUMENTS')!

        expect(documents.path).toBe(paths.ATTACHMENT.HAVE_PHOTO)
      })

      it('does not treat risk information as optional when the notifying organisation is not a court or home office', async () => {
        order = {
          type: 'REINSTALL_DEVICE',
          interestedParties: { notifyingOrganisation: 'PROBATION' },
          monitoringConditions: { startDate: new Date(2040, 0).toISOString() },
        } as Order
        const tasks: Task[] = [
          {
            section: 'RISK_INFORMATION',
            name: 'DETAILS_OF_INSTALLATION',
            path: paths.INSTALLATION_AND_RISK.DETAILS_OF_INSTALLATION,
            state: 'REQUIRED',
            completed: false,
          },
        ]
        mockTaskListService.getTasks.mockReturnValue(tasks)

        const sections = await service.getSectionsForOrder(order)

        const risk = sections.find(sec => sec.name === 'RISK_INFORMATION')!
        expect(risk.completed).toBe(false)
      })
    })
  })
})
