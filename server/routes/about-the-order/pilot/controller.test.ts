import { Request, Response, NextFunction } from 'express'
import { createMockRequest, createMockResponse } from '../../../../test/mocks/mockExpress'
import PilotController from './controller'
import InMemoryMonitoringConditionsStore from '../../store/inMemoryStore'
import MonitoringConditionsStoreService from '../../monitoring-conditions/monitoringConditionsStoreService'
import { Order } from '../../../models/Order'
import { getMockOrder } from '../../../../test/mocks/mockOrder'
import paths from '../../../constants/paths'

jest.mock('../../monitoring-conditions/monitoringConditionsStoreService')

describe('pilot controller', () => {
  let mockDataStore: InMemoryMonitoringConditionsStore
  let mockMonitoringConditionsStoreService: jest.Mocked<MonitoringConditionsStoreService>
  let mockOrder: Order
  let req: Request
  let res: Response
  let next: NextFunction
  let controller: PilotController

  beforeEach(() => {
    mockDataStore = new InMemoryMonitoringConditionsStore()
    mockMonitoringConditionsStoreService = new MonitoringConditionsStoreService(
      mockDataStore,
    ) as jest.Mocked<MonitoringConditionsStoreService>
    mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({})
    controller = new PilotController(mockMonitoringConditionsStoreService)

    mockOrder = getMockOrder()

    mockOrder = {
      ...mockOrder,
      interestedParties: {
        notifyingOrganisation: 'PROBATION',
        notifyingOrganisationName: '',
        notifyingOrganisationEmail: 'test@test.com',
        responsibleOfficerName: 'John Smith',
        responsibleOfficerPhoneNumber: '01234567890',
        responsibleOrganisation: 'PROBATION',
        responsibleOrganisationRegion: 'GREATER_MANCHESTER',
        responsibleOrganisationEmail: 'test2@test.com',
      },
    }

    req = createMockRequest()
    req.order = mockOrder
    req.flash = jest.fn()

    res = createMockResponse()
    next = jest.fn()
  })

  it('calls render with the correct view', async () => {
    await controller.view(req, res, next)

    expect(res.render).toHaveBeenCalledWith(
      'pages/order/monitoring-conditions/order-type-description/pilot',
      expect.anything(),
    )
  })

  describe('view', () => {
    it('no pilot in store', async () => {
      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ pilot: { value: '' } }))
    })

    it('pilot in store', async () => {
      mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({
        pilot: 'ACQUISITIVE_CRIME_PROJECT',
      })

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          pilot: { value: 'ACQUISITIVE_CRIME_PROJECT' },
        }),
      )
    })

    it('hdc yes questions', async () => {
      mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({
        hdc: 'YES',
      })

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          items: [
            {
              disabled: false,
              text: 'Domestic Abuse Perpetrator on Licence (DAPOL)',
              value: 'DOMESTIC_ABUSE_PERPETRATOR_ON_LICENCE_HOME_DETENTION_CURFEW_DAPOL_HDC',
            },
            {
              text: 'GPS acquisitive crime (EMAC)',
              value: 'GPS_ACQUISITIVE_CRIME_HOME_DETENTION_CURFEW',
            },
            {
              disabled: false,
              text: 'Licence Variation Project',
              value: 'LICENCE_VARIATION_PROJECT',
              conditional: {
                html: 'The pathfinder or programme is only for probation practitioners varying a licence in response to an escalation of risk or as an alternative to recall.',
              },
            },
            {
              divider: 'or',
            },
            {
              text: 'They are not part of any of these pathfinders or programmes',
              value: 'UNKNOWN',
            },
          ],
        }),
      )
    })

    it('hdc no questions', async () => {
      mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({
        hdc: 'NO',
      })
      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          items: [
            {
              disabled: false,
              text: 'Domestic Abuse Perpetrator on Licence (DAPOL)',
              value: 'DOMESTIC_ABUSE_PERPETRATOR_ON_LICENCE_DAPOL',
            },
            {
              text: 'GPS acquisitive crime (EMAC)',
              value: 'GPS_ACQUISITIVE_CRIME_PAROLE',
            },
            {
              disabled: false,
              text: 'Licence Variation Project',
              value: 'LICENCE_VARIATION_PROJECT',
              conditional: {
                html: 'The pathfinder or programme is only for probation practitioners varying a licence in response to an escalation of risk or as an alternative to recall.',
              },
            },
            {
              divider: 'or',
            },
            {
              text: 'They are not part of any of these pathfinders or programmes',
              value: 'UNKNOWN',
              conditional: {
                html: 'To be eligible for tagging the device wearer must either be part of a pathfinder or programme or have Alcohol Monitoring on Licence (AML) as a licence condition.',
              },
            },
          ],
        }),
      )
    })

    it('disables licence variation when responsible organisation is not probation', async () => {
      mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({
        hdc: 'NO',
      })

      req.order = {
        ...mockOrder,
        interestedParties: {
          ...mockOrder.interestedParties,
          notifyingOrganisation: 'PROBATION',
          responsibleOrganisation: 'POLICE',
          responsibleOrganisationRegion: 'CHESHIRE',
        },
      }

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          items: expect.arrayContaining([
            expect.objectContaining({
              disabled: true,
              text: 'Licence Variation Project',
              value: 'LICENCE_VARIATION_PROJECT',
            }),
          ]),
        }),
      )
    })

    it('hdc isSentencingAct hide hint', async () => {
      mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({
        hdc: 'NO',
      })
      req.order!.isSentencingAct = true

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          items: expect.arrayContaining([
            expect.objectContaining({
              text: 'They are not part of any of these pathfinders or programmes',
              value: 'UNKNOWN',
              conditional: {
                html: '',
              },
            }),
          ]),
        }),
      )
    })

    it('disables DAPOL option when responsible organisation is not probation', async () => {
      mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({
        hdc: 'NO',
      })

      req.order = {
        ...mockOrder,
        interestedParties: {
          ...mockOrder.interestedParties,
          notifyingOrganisation: 'PROBATION',
          responsibleOrganisation: 'POLICE',
          responsibleOrganisationRegion: 'CHESHIRE',
        },
      }

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          items: expect.arrayContaining([
            expect.objectContaining({
              disabled: true,
              text: 'Domestic Abuse Perpetrator on Licence (DAPOL)',
              value: 'DOMESTIC_ABUSE_PERPETRATOR_ON_LICENCE_DAPOL',
            }),
          ]),
        }),
      )
    })

    it('allows all non-licence pilots for a past-dated probation variation when responsible organisation and region are missing', async () => {
      mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({ hdc: 'NO' })
      req.order = {
        ...mockOrder,
        type: 'VARIATION',
        monitoringConditions: {
          ...mockOrder.monitoringConditions,
          startDate: '2000-01-01T00:00:00.000Z',
        },
        interestedParties: {
          ...mockOrder.interestedParties,
          responsibleOrganisation: null,
          responsibleOrganisationRegion: null,
        },
      }

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          items: expect.arrayContaining([
            expect.objectContaining({
              disabled: false,
              text: 'Domestic Abuse Perpetrator on Licence (DAPOL)',
              value: 'DOMESTIC_ABUSE_PERPETRATOR_ON_LICENCE_DAPOL',
            }),
            { text: 'GPS acquisitive crime (EMAC)', value: 'GPS_ACQUISITIVE_CRIME_PAROLE' },
            {
              text: 'They are not part of any of these pathfinders or programmes',
              value: 'UNKNOWN',
              conditional: {
                html: 'To be eligible for tagging the device wearer must either be part of a pathfinder or programme or have Alcohol Monitoring on Licence (AML) as a licence condition.',
              },
            },
          ]),
        }),
      )
      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          items: expect.not.arrayContaining([expect.objectContaining({ value: 'LICENCE_VARIATION_PROJECT' })]),
        }),
      )
    })

    it('retains existing pilot restrictions for a future-dated probation variation', async () => {
      mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({ hdc: 'NO' })
      req.order = {
        ...mockOrder,
        type: 'VARIATION',
        monitoringConditions: {
          ...mockOrder.monitoringConditions,
          startDate: '2999-01-01T00:00:00.000Z',
        },
        interestedParties: {
          ...mockOrder.interestedParties,
          responsibleOrganisation: 'POLICE',
          responsibleOrganisationRegion: null,
        },
      }

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          items: expect.arrayContaining([
            expect.objectContaining({
              disabled: true,
              text: 'Domestic Abuse Perpetrator on Licence (DAPOL)',
              value: 'DOMESTIC_ABUSE_PERPETRATOR_ON_LICENCE_DAPOL',
            }),
            expect.objectContaining({
              disabled: true,
              text: 'Licence Variation Project',
              value: 'LICENCE_VARIATION_PROJECT',
            }),
          ]),
        }),
      )
    })

    it.each(['PRISON', 'HOME_OFFICE', 'YOUTH_COURT'] as const)(
      'allows all non-licence pilots for a past-dated variation notified by %s',
      async notifyingOrganisation => {
        mockMonitoringConditionsStoreService.getMonitoringConditions.mockResolvedValue({ hdc: 'NO' })
        req.order = {
          ...mockOrder,
          type: 'VARIATION',
          monitoringConditions: {
            ...mockOrder.monitoringConditions,
            startDate: '2000-01-01T00:00:00.000Z',
          },
          interestedParties: {
            ...mockOrder.interestedParties,
            notifyingOrganisation,
            responsibleOrganisation: 'POLICE',
            responsibleOrganisationRegion: null,
          },
        }

        await controller.view(req, res, next)

        expect(res.render).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            items: expect.arrayContaining([
              expect.objectContaining({
                disabled: false,
                text: 'Domestic Abuse Perpetrator on Licence (DAPOL)',
                value: 'DOMESTIC_ABUSE_PERPETRATOR_ON_LICENCE_DAPOL',
              }),
              { text: 'GPS acquisitive crime (EMAC)', value: 'GPS_ACQUISITIVE_CRIME_PAROLE' },
              expect.objectContaining({ value: 'UNKNOWN' }),
            ]),
          }),
        )
        expect(res.render).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            items: expect.not.arrayContaining([expect.objectContaining({ value: 'LICENCE_VARIATION_PROJECT' })]),
          }),
        )
      },
    )

    it('validation errors', async () => {
      req.flash = jest.fn().mockReturnValueOnce([
        {
          error: 'Select the type of pathfinder or programme the device wearer is part of',
          field: 'pilot',
        },
      ])

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          pilot: {
            value: '',
            error: { text: 'Select the type of pathfinder or programme the device wearer is part of' },
          },
          errorSummary: {
            errorList: [
              { href: '#pilot', text: 'Select the type of pathfinder or programme the device wearer is part of' },
            ],
            titleText: 'There is a problem',
          },
        }),
      )
    })
  })

  describe('update', () => {
    it('validates', async () => {
      req.body = {
        action: 'continue',
      }
      await controller.update(req, res, next)

      expect(req.flash).toHaveBeenCalledWith('validationErrors', [
        { error: 'Select the type of pathfinder or programme the device wearer is part of', field: 'pilot' },
      ])

      expect(res.redirect).toHaveBeenCalledWith(
        paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PATHFINDER_PROGRAMME.replace(':orderId', req.order!.id),
      )
    })

    it('saves pilot', async () => {
      req.body = {
        action: 'continue',
        pilot: 'ACQUISITIVE_CRIME_PROJECT',
      }
      await controller.update(req, res, next)

      expect(mockMonitoringConditionsStoreService.updateField).toHaveBeenCalledWith(
        req.order,
        'pilot',
        'ACQUISITIVE_CRIME_PROJECT',
      )

      expect(res.redirect).toHaveBeenCalledWith(
        paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PRARR.replace(':orderId', req.order!.id),
      )
    })

    it('redirects to offence type if gps acquisitive crime', async () => {
      req.body = {
        action: 'continue',
        pilot: 'GPS_ACQUISITIVE_CRIME_PAROLE',
      }
      await controller.update(req, res, next)

      expect(res.redirect).toHaveBeenCalledWith(
        paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.OFFENCE_TYPE.replace(':orderId', req.order!.id),
      )
    })

    it('redirects to DAPOL error missed page when conditions are met (ddv6, notifyOrg is probation, DAPOL pilot)', async () => {
      req.order = {
        ...mockOrder,
        dataDictionaryVersion: 'DDV6',
        interestedParties: {
          notifyingOrganisation: 'PROBATION',
          notifyingOrganisationName: '',
          notifyingOrganisationEmail: 'notifying@organisation',
          responsibleOrganisation: 'PROBATION',
          responsibleOrganisationEmail: 'responsible@organisation',
          responsibleOrganisationRegion: 'NORTH_EAST',
          responsibleOfficerName: 'name',
          responsibleOfficerPhoneNumber: '01234567891',
        },
      }

      req.body = {
        action: 'continue',
        pilot: 'DOMESTIC_ABUSE_PERPETRATOR_ON_LICENCE_DAPOL',
      }

      await controller.update(req, res, next)

      expect(res.redirect).toHaveBeenCalledWith(
        paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.DAPOL_MISSED_IN_ERROR.replace(':orderId', req.order!.id),
      )
    })

    it('redirects to PRARR if DAPOL pilot selected but not ddv6 order', async () => {
      req.order = {
        ...mockOrder,
        interestedParties: {
          notifyingOrganisation: 'PROBATION',
          notifyingOrganisationName: '',
          notifyingOrganisationEmail: 'notifying@organisation',
          responsibleOrganisation: 'PROBATION',
          responsibleOrganisationEmail: 'responsible@organisation',
          responsibleOrganisationRegion: 'NORTH_EAST',
          responsibleOfficerName: 'name',
          responsibleOfficerPhoneNumber: '01234567891',
        },
      }

      req.body = {
        action: 'continue',
        pilot: 'DOMESTIC_ABUSE_PERPETRATOR_ON_LICENCE_DAPOL',
      }

      await controller.update(req, res, next)

      expect(res.redirect).toHaveBeenCalledWith(
        paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PRARR.replace(':orderId', req.order!.id),
      )
    })

    it('redirects to PRARR if DAPOL pilot selected but notify org is not probation', async () => {
      req.order = {
        ...mockOrder,
        dataDictionaryVersion: 'DDV6',
        interestedParties: {
          notifyingOrganisation: 'PRISON',
          notifyingOrganisationName: 'FELTHAM_YOUNG_OFFENDER_INSTITUTION',
          notifyingOrganisationEmail: 'test@test.com',
          responsibleOfficerName: 'John Smith',
          responsibleOfficerPhoneNumber: '01234567890',
          responsibleOrganisation: 'PROBATION',
          responsibleOrganisationRegion: 'NORTH_EAST',
          responsibleOrganisationEmail: 'test2@test.com',
        },
      }

      req.body = {
        action: 'continue',
        pilot: 'DOMESTIC_ABUSE_PERPETRATOR_ON_LICENCE_DAPOL',
      }

      await controller.update(req, res, next)

      expect(res.redirect).toHaveBeenCalledWith(
        paths.MONITORING_CONDITIONS.ORDER_TYPE_DESCRIPTION.PRARR.replace(':orderId', req.order!.id),
      )
    })
  })
})
