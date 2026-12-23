import {
  createDeviceWearer,
  createInterestedParties,
  createMonitoringConditions,
  getFilledMockOrder,
  getMockOrder,
} from '../../test/mocks/mockOrder'
import paths from '../constants/paths'
import TaskListService, { Page, Task } from './taskListService'
import { Order } from '../models/Order'

describe('TaskListService', () => {
  const monitoringConditionsPath = paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.ORDER_TYPE

  describe('about the order tasks', () => {
    it('puts the order type task under the about the order section', () => {
      const tasks = new TaskListService().getTasks(getMockOrder())

      expect(tasks.filter(task => task.section === 'ABOUT_THE_ORDER').map(task => [task.name, task.path])).toEqual([
        ['MONITORING_CONDITIONS', monitoringConditionsPath],
        ['CHECK_ANSWERS_ABOUT_THE_ORDER', paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS],
      ])
      expect(
        tasks.filter(task => task.section === 'ELECTRONIC_MONITORING_CONDITIONS').map(task => task.name),
      ).not.toContain('MONITORING_CONDITIONS')
    })
  })

  describe('risk information tasks', () => {
    it.each([
      ['PRISON', ['DETAILS_OF_INSTALLATION', 'OFFENCE', 'OFFENCE_OTHER_INFO', 'CHECK_ANSWERS_INSTALLATION_AND_RISK']],
      ['FAMILY_COURT', ['DETAILS_OF_INSTALLATION', 'CHECK_ANSWERS_INSTALLATION_AND_RISK']],
      ['CIVIL_COUNTY_COURT', ['DETAILS_OF_INSTALLATION', 'CHECK_ANSWERS_INSTALLATION_AND_RISK']],
      ['HOME_OFFICE', ['DETAILS_OF_INSTALLATION', 'IS_MAPPA', 'MAPPA', 'CHECK_ANSWERS_INSTALLATION_AND_RISK']],
    ] as const)('uses the %s risk information profile', (notifyingOrganisation, expectedPages) => {
      const order = getMockOrder({
        interestedParties: {
          ...getMockOrder().interestedParties!,
          notifyingOrganisation,
        },
      })

      const tasks = new TaskListService().getTasks(order)

      expect(tasks.filter(task => task.section === 'RISK_INFORMATION').map(task => task.name)).toEqual(expectedPages)
    })

    it('makes risk information and additional documents optional for Home Office variations', () => {
      const order = getMockOrder({
        type: 'VARIATION',
        interestedParties: {
          ...getMockOrder().interestedParties!,
          notifyingOrganisation: 'HOME_OFFICE',
        },
      })

      const tasks = new TaskListService().getTasks(order)

      expect(tasks.find(task => task.name === 'DETAILS_OF_INSTALLATION')?.state).toBe('OPTIONAL')

      expect(tasks.find(task => task.name === 'ATTACHMENTS_HAVE_PHOTO')?.state).toBe('OPTIONAL')
    })

    it('makes risk information and additional documents optional for court variations', () => {
      const order = getMockOrder({
        type: 'VARIATION',
        interestedParties: {
          ...getMockOrder().interestedParties!,
          notifyingOrganisation: 'CIVIL_COUNTY_COURT',
          notifyingOrganisationName: 'YEOVIL_COUNTY_AND_CIVIL_COURT',
          notifyingOrganisationEmail: 'notifying@organisation',
        },
      })

      const tasks = new TaskListService().getTasks(order)

      expect(tasks.find(task => task.name === 'DETAILS_OF_INSTALLATION')?.state).toBe('OPTIONAL')

      expect(tasks.find(task => task.name === 'ATTACHMENTS_HAVE_PHOTO')?.state).toBe('OPTIONAL')
    })
  })

  describe('getNextPage', () => {
    it('should return contact details if current page is device wearer and adultAtTheTimeOfInstallation is true', () => {
      // Given
      const currentPage = 'DEVICE_WEARER'
      const taskListService = new TaskListService()
      const order = getMockOrder({
        deviceWearer: createDeviceWearer({ adultAtTimeOfInstallation: true }),
      })

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.CONTACT_INFORMATION.CONTACT_DETAILS.replace(':orderId', order.id))
    })

    it('should return responsible adult if current page is device wearer and adultAtTheTimeOfInstallation is false', () => {
      // Given
      const currentPage = 'DEVICE_WEARER'
      const taskListService = new TaskListService()
      const order = getMockOrder({
        interestedParties: createInterestedParties({ notifyingOrganisation: 'YOUTH_CUSTODY_SERVICE' }),
        deviceWearer: createDeviceWearer({ adultAtTimeOfInstallation: false }),
      })

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.ABOUT_THE_DEVICE_WEARER.RESPONSIBLE_ADULT.replace(':orderId', order.id))
    })

    it('skips responsible adult details for an ordinary prison despite a saved Yes answer', () => {
      const order = getMockOrder({
        interestedParties: createInterestedParties({
          notifyingOrganisation: 'PRISON',
          notifyingOrganisationName: 'BEDFORD_PRISON',
        }),
        deviceWearer: createDeviceWearer({ adultAtTimeOfInstallation: false }),
      })
      const service = new TaskListService()

      expect(service.getTasks(order).find(task => task.name === 'RESPONSIBLE_ADULT')?.state).toBe('NOT_REQUIRED')
      expect(service.getNextPage('DEVICE_WEARER', order)).toBe(
        paths.CONTACT_INFORMATION.CONTACT_DETAILS.replace(':orderId', order.id),
      )
    })

    it('should return contact details if current page is responsible adult', () => {
      // Given
      const currentPage = 'RESPONSIBLE_ADULT'
      const taskListService = new TaskListService()
      const order = getMockOrder()

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.CONTACT_INFORMATION.CONTACT_DETAILS.replace(':orderId', order.id))
    })

    it('should return device wearer page if current page is identity numbers', () => {
      // Given
      const currentPage = 'IDENTITY_NUMBERS'
      const taskListService = new TaskListService()
      const order = getMockOrder()

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.ABOUT_THE_DEVICE_WEARER.DEVICE_WEARER_DETAILS.replace(':orderId', order.id))
    })

    it('should go to monitoring conditions if current page is device wearer check your answers', () => {
      // Given
      const currentPage = 'CHECK_ANSWERS_DEVICE_WEARER'
      const taskListService = new TaskListService()
      const order = getMockOrder()

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(monitoringConditionsPath.replace(':orderId', order.id))
    })

    it('should return no fixed abode if current page is contact details', () => {
      // Given
      const currentPage = 'CONTACT_DETAILS'
      const taskListService = new TaskListService()
      const order = getMockOrder()

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.CONTACT_INFORMATION.NO_FIXED_ABODE.replace(':orderId', order.id))
    })

    it('should go to device wearer cya if current page is no fixed abode and noFixedAbode is true', () => {
      // Given
      const currentPage = 'NO_FIXED_ABODE'
      const taskListService = new TaskListService()
      const order = getMockOrder({
        deviceWearer: createDeviceWearer({ noFixedAbode: true }),
      })

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.ABOUT_THE_DEVICE_WEARER.CHECK_YOUR_ANSWERS.replace(':orderId', order.id))
    })

    it('should return find address if current page is no fixed abode and noFixedAbode is false', () => {
      // Given
      const currentPage = 'NO_FIXED_ABODE'
      const taskListService = new TaskListService()
      const order = getMockOrder({
        deviceWearer: createDeviceWearer({ noFixedAbode: false }),
      })

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(
        paths.POSTCODE_LOOKUP.FIND_ADDRESS.replace(':addressType', 'PRIMARY').replace(':orderId', order.id),
      )
    })

    it('should return device wearer cya if current page is primary address', () => {
      // Given
      const currentPage = 'PRIMARY_ADDRESS'
      const taskListService = new TaskListService()
      const order = getMockOrder({
        deviceWearer: createDeviceWearer({ noFixedAbode: false }),
      })

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.ABOUT_THE_DEVICE_WEARER.CHECK_YOUR_ANSWERS.replace(':orderId', order.id))
    })

    it('should return identity numbers if current page is interested parties cya', () => {
      // Given
      const currentPage = 'CHECK_ANSWERS_INTERESTED_PARTIES'
      const taskListService = new TaskListService()
      const order = getMockOrder()

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.ABOUT_THE_DEVICE_WEARER.IDENTITY_NUMBERS.replace(':orderId', order.id))
    })

    it('should return offence if current page is details of installation', () => {
      // Given
      const currentPage = 'DETAILS_OF_INSTALLATION'
      const taskListService = new TaskListService()
      const order = getMockOrder()

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.INSTALLATION_AND_RISK.OFFENCE_NEW_ITEM.replace(':orderId', order.id))
    })

    it('should go to details of installation if current page is monitoring conditions check your answers', () => {
      // Given
      const currentPage = 'CHECK_ANSWERS_MONITORING_CONDITIONS'
      const taskListService = new TaskListService()
      const order = getMockOrder()

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.INSTALLATION_AND_RISK.RISK_BEHAVIOUR.replace(':orderId', order.id))
    })

    it('should return installation appointment if current page is installation location and location is PRISON', () => {
      // Given
      const currentPage = 'INSTALLATION_LOCATION'
      const taskListService = new TaskListService()
      const order = getMockOrder({ installationLocation: { location: 'PRISON' } })
      order.monitoringConditions.alcohol = true
      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.MONITORING_CONDITIONS.INSTALLATION_APPOINTMENT.replace(':orderId', order.id))
    })

    it('should return installation appointment if current page is installation location and location is PROBATION_OFFICE', () => {
      // Given
      const currentPage = 'INSTALLATION_LOCATION'
      const taskListService = new TaskListService()
      const order = getMockOrder({
        installationLocation: { location: 'PROBATION_OFFICE' },
      })
      order.monitoringConditions.alcohol = true
      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.MONITORING_CONDITIONS.INSTALLATION_APPOINTMENT.replace(':orderId', order.id))
    })

    it('should return find installation address if current page is installation appointment', () => {
      // Given
      const currentPage = 'INSTALLATION_APPOINTMENT'
      const taskListService = new TaskListService()
      const order = getMockOrder({ installationLocation: { location: 'PRISON' } })
      order.monitoringConditions.alcohol = true

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(
        paths.POSTCODE_LOOKUP.FIND_ADDRESS.replace(':addressType', 'INSTALLATION').replace(':orderId', order.id),
      )
    })

    it('should return check your answers page if current page is installation address and alcohol was selected', () => {
      // Given
      const currentPage = 'INSTALLATION_ADDRESS'
      const taskListService = new TaskListService()
      const order = getMockOrder({
        monitoringConditions: createMonitoringConditions({
          alcohol: true,
        }),
      })

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(paths.MONITORING_CONDITIONS.CHECK_YOUR_ANSWERS.replace(':orderId', order.id))
    })

    it('should return attachments if current page is installation and risk check your answers', () => {
      // Given
      const currentPage = 'CHECK_ANSWERS_INSTALLATION_AND_RISK'
      const taskListService = new TaskListService()
      const order = getMockOrder()

      // When
      const nextPage = taskListService.getNextPage(currentPage, order)

      // Then
      expect(nextPage).toBe(
        paths.ATTACHMENT.FILE_VIEW.replace(':orderId', order.id).replace(':fileType(photo_Id|licence)', 'licence'),
      )
    })

    it.each([
      ['DEVICE_WEARER', paths.ABOUT_THE_DEVICE_WEARER.CHECK_YOUR_ANSWERS],
      ['MONITORING_CONDITIONS', paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS],
      ['DETAILS_OF_INSTALLATION', paths.INSTALLATION_AND_RISK.CHECK_YOUR_ANSWERS],
    ])(
      'should return check your answers if all pages have been completed for that section',
      (page: string, url: string) => {
        // Given
        const currentPage = page as Page
        const taskListService = new TaskListService()
        const order = getFilledMockOrder({
          dataDictionaryVersion: 'DDV6',
          detailsOfInstallation: {
            riskCategory: [],
            genderRiskDetails: '',
            riskDetails: '',
          },
          offences: [{ offenceType: 'SEXUAL_OFFENCES' }],
          offenceAdditionalDetails: { additionalDetails: '' },
          monitoringConditions: createMonitoringConditions({
            isValid: true,
          }),
        })

        // When
        const nextPage = taskListService.getNextPage(currentPage, order)

        // Then
        expect(nextPage).toBe(url.replace(':orderId', order.id))
      },
    )
  })

  it('should go to the monitoring type page after the about the order check your answers page', () => {
    const order = getFilledMockOrder({ monitoringConditions: createMonitoringConditions({ isValid: true }) })

    const nextPage = new TaskListService().getNextPage('CHECK_ANSWERS_ABOUT_THE_ORDER', order)

    expect(nextPage).toBe(
      paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.MONITORING_TYPE.replace(':orderId', order.id),
    )
  })

  describe('getNextCheckYourAnswersPage', () => {
    let order: Order
    beforeAll(() => {
      order = getMockOrder({
        status: 'SUBMITTED',
        deviceWearer: createDeviceWearer({
          firstName: '',
          adultAtTimeOfInstallation: false,
          noFixedAbode: false,
        }),
        monitoringConditions: createMonitoringConditions({
          curfew: true,
          alcohol: true,
          exclusionZone: true,
          trail: true,
          mandatoryAttendance: true,
        }),
      })
    })

    it('returns about the order CYA if current page is device wearer CYA', () => {
      const taskListService = new TaskListService()

      const nextPage = taskListService.getNextCheckYourAnswersPage('CHECK_ANSWERS_DEVICE_WEARER', order)

      expect(nextPage).toBe(paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS.replace(':orderId', order.id))
    })

    it('returns monitoring conditions CYA if current page is about the order CYA', () => {
      const taskListService = new TaskListService()

      const nextPage = taskListService.getNextCheckYourAnswersPage('CHECK_ANSWERS_ABOUT_THE_ORDER', order)

      expect(nextPage).toBe(paths.MONITORING_CONDITIONS.CHECK_YOUR_ANSWERS.replace(':orderId', order.id))
    })

    it('returns risk information CYA if current page is monitoring conditions CYA', () => {
      const taskListService = new TaskListService()

      const nextPage = taskListService.getNextCheckYourAnswersPage('CHECK_ANSWERS_MONITORING_CONDITIONS', order)

      expect(nextPage).toBe(paths.INSTALLATION_AND_RISK.CHECK_YOUR_ANSWERS.replace(':orderId', order.id))
    })

    it('returns the summary page if current page is last CYA page', () => {
      const taskListService = new TaskListService()

      const nextPage = taskListService.getNextCheckYourAnswersPage('CHECK_ANSWERS_INSTALLATION_AND_RISK', order)

      expect(nextPage).toBe(paths.ORDER.SUMMARY.replace(':orderId', order.id))
    })
  })

  describe('getCheckYourAnswerPathForSection', () => {
    it('extracts the correct link when check your answers is the only task', () => {
      const tasks: Task[] = []
      tasks.push({
        section: 'RISK_INFORMATION',
        name: 'CHECK_ANSWERS_INSTALLATION_AND_RISK',
        path: paths.INSTALLATION_AND_RISK.CHECK_YOUR_ANSWERS,
        state: 'HIDDEN',
        completed: true,
      })

      const taskListService = new TaskListService()

      const result = taskListService.getCheckYourAnswersPathForSection(tasks)

      expect(result).toBe(paths.INSTALLATION_AND_RISK.CHECK_YOUR_ANSWERS)
    })

    it('extracts the correct link when sections contains multiple tasks', () => {
      const tasks: Task[] = []
      tasks.push({
        section: 'RISK_INFORMATION',
        name: 'CHECK_ANSWERS_INSTALLATION_AND_RISK',
        path: paths.INSTALLATION_AND_RISK.CHECK_YOUR_ANSWERS,
        state: 'HIDDEN',
        completed: true,
      })
      tasks.push({
        section: 'RISK_INFORMATION',
        name: 'INSTALLATION_AND_RISK',
        path: paths.INSTALLATION_AND_RISK.BASE_URL,
        state: 'REQUIRED',
        completed: true,
      })

      const taskListService = new TaskListService()

      const result = taskListService.getCheckYourAnswersPathForSection(tasks)

      expect(result).toBe(paths.INSTALLATION_AND_RISK.CHECK_YOUR_ANSWERS)
    })

    it('defaults to first link if there is on check your answers page', () => {
      const tasks: Task[] = []
      tasks.push({
        section: 'RISK_INFORMATION',
        name: 'INSTALLATION_AND_RISK',
        path: paths.INSTALLATION_AND_RISK.BASE_URL,
        state: 'REQUIRED',
        completed: true,
      })

      const taskListService = new TaskListService()

      const result = taskListService.getCheckYourAnswersPathForSection(tasks)

      expect(result).toBe(paths.INSTALLATION_AND_RISK.BASE_URL)
    })
  })

  describe('get next task path', () => {
    it('returns the first incomplete completable path', () => {
      const tasks: Task[] = []
      tasks.push({
        section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        name: 'INTERESTED_PARTIES',
        path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
        state: 'REQUIRED',
        completed: true,
      })

      tasks.push({
        section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        name: 'INTERESTED_PARTIES',
        path: paths.INTEREST_PARTIES.RESPONSIBLE_OFFICER,
        state: 'REQUIRED',
        completed: false,
      })

      const taskListService = new TaskListService()

      const result = taskListService.getNextTaskPath(tasks, 'mockOrderId')

      expect(result).toBe(paths.INTEREST_PARTIES.RESPONSIBLE_OFFICER.replace(':orderId', 'mockOrderId'))
    })

    it('returns the versioned path if version id is provided', () => {
      const tasks: Task[] = []
      tasks.push({
        section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        name: 'INTERESTED_PARTIES',
        path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
        state: 'REQUIRED',
        completed: true,
      })

      const taskListService = new TaskListService()

      const mockOrderId = 'mockOrderId'
      const mockVersionId = 'mockVersionId'
      const result = taskListService.getNextTaskPath(tasks, mockOrderId, mockVersionId)

      expect(result).toBe(
        paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION.replace(':orderId', mockOrderId).replace(
          `order/${mockOrderId}`,
          `order/${mockOrderId}/version/${mockVersionId}`,
        ),
      )
    })

    it('defaults to first task if all tasks are not required', () => {
      const tasks: Task[] = []
      tasks.push({
        section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        name: 'INTERESTED_PARTIES',
        path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
        state: 'NOT_REQUIRED',
        completed: true,
      })

      tasks.push({
        section: 'ABOUT_THE_NOTIFYING_AND_RESPONSIBLE_ORGANISATIONS',
        name: 'INTERESTED_PARTIES',
        path: paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION,
        state: 'NOT_REQUIRED',
        completed: true,
      })

      const taskListService = new TaskListService()

      const mockOrderId = 'mockOrderId'
      const result = taskListService.getNextTaskPath(tasks, mockOrderId)

      expect(result).toBe(paths.INTEREST_PARTIES.NOTIFYING_ORGANISATION.replace(':orderId', mockOrderId))
    })
  })

  describe('getTasks', () => {
    it('does not require sentencing act selection when a prison order has no legacy flag', () => {
      const order = getMockOrder({
        interestedParties: createInterestedParties({ notifyingOrganisation: 'PRISON' }),
      })

      const task = new TaskListService().getTasks(order).find(taskEntry => taskEntry.name === 'SENTENCING_ACT')

      expect(task?.state).toBe('DISABLED')
      expect(task?.completed).toBe(false)
    })

    describe('additional documents for a probation change to an order', () => {
      const probationVariation = (startDate: string, overrides: Partial<Order> = {}) =>
        getMockOrder({
          type: 'VARIATION',
          interestedParties: createInterestedParties({ notifyingOrganisation: 'PROBATION' }),
          monitoringConditions: createMonitoringConditions({ startDate }),
          ...overrides,
        })
      const additionalDocumentTasks = (order: Order) =>
        new TaskListService().getTasks(order).filter(task => task.section === 'ADDITIONAL_DOCUMENTS')

      it('asks whether a new document is needed instead of the licence upload when the order has started', () => {
        const tasks = additionalDocumentTasks(probationVariation('2020-01-01T00:00:00.000Z'))

        expect(tasks.map(task => task.name)).toEqual([
          'ATTACHMENTS_NEW_DOCUMENT',
          'LICENCE_ATTACHMENT',
          'ATTACHMENTS_HAVE_PHOTO',
          'PHOTO_ATTACHMENT',
          'CHECK_ANSWERS_ATTACHMENTS',
        ])
        expect(tasks[0]).toEqual(
          expect.objectContaining({ path: paths.ATTACHMENT.NEW_DOCUMENT, state: 'REQUIRED', completed: false }),
        )
      })

      it('requires the document upload once the user says a new document is needed', () => {
        const tasks = additionalDocumentTasks(
          probationVariation('2020-01-01T00:00:00.000Z', { orderParameters: { haveLicence: true } }),
        )

        expect(tasks.find(task => task.name === 'LICENCE_ATTACHMENT')).toEqual(
          expect.objectContaining({ state: 'REQUIRED', completed: false }),
        )
      })

      it('keeps the licence upload when the order has not started yet', () => {
        const tasks = additionalDocumentTasks(probationVariation('2099-01-01T00:00:00.000Z'))

        expect(tasks.map(task => task.name)).toContain('LICENCE_ATTACHMENT')
        expect(tasks.map(task => task.name)).not.toContain('ATTACHMENTS_NEW_DOCUMENT')
      })

      it.each(['PRISON', 'YOUTH_CUSTODY_SERVICE'] as const)(
        'keeps the licence upload for a %s change to an order that has started',
        notifyingOrganisation => {
          const tasks = additionalDocumentTasks(
            probationVariation('2020-01-01T00:00:00.000Z', {
              interestedParties: createInterestedParties({ notifyingOrganisation }),
            }),
          )

          expect(tasks.map(task => task.name)).toContain('LICENCE_ATTACHMENT')
        },
      )

      it('is complete once the user says no new document is needed', () => {
        const tasks = additionalDocumentTasks(
          probationVariation('2020-01-01T00:00:00.000Z', { orderParameters: { haveLicence: false } }),
        )

        expect(tasks.find(task => task.name === 'ATTACHMENTS_NEW_DOCUMENT')?.completed).toBe(true)
        expect(tasks.find(task => task.name === 'LICENCE_ATTACHMENT')).toEqual(
          expect.objectContaining({ state: 'NOT_REQUIRED', completed: true }),
        )
      })

      it('keeps the licence upload for a new probation order', () => {
        const tasks = additionalDocumentTasks(probationVariation('2020-01-01T00:00:00.000Z', { type: 'REQUEST' }))

        expect(tasks.map(task => task.name)).toContain('LICENCE_ATTACHMENT')
      })
    })
  })
})
