import RiskAtInstallationService from '../riskAtInstallationService'
import CheckRiskController from './controller'
import { NextFunction, Request, Response } from 'express'
import RiskAtInstallationStoreService from '../riskAtInstallationStoreService'
import InMemoryStore from '../../store/inMemoryStore'
import RestClient from '../../../data/restClient'
import { createMockRequest, createMockResponse } from '../../../../test/mocks/mockExpress'
import paths from '../../../constants/paths'
import { ValidationResult } from '../../../models/Validation'


jest.mock('../riskAtInstallationService')

describe('CheckRiskController', () => {
  let service: jest.Mocked<RiskAtInstallationService>
  let controller: CheckRiskController
  let req: Request
  let res: Response
  const next: NextFunction = jest.fn()
  
  const pathFor = (path: string) => path.replace(':orderId', req.order!.id)
  
  beforeEach(() => {
    service = new RiskAtInstallationService(
      new RiskAtInstallationStoreService(new InMemoryStore()),
      {} as RestClient,
    ) as jest.Mocked<RiskAtInstallationService>
    
    service.submit.mockResolvedValue({ riskCategory: [], riskDetails: '', riskCheck: 'NO'})
    
    controller = new CheckRiskController(service)

    req = createMockRequest()
    req.flash = jest.fn().mockReturnValue([])
    res = createMockResponse()
  })

  describe('update', () => {
    it('saves YES and go to the risk pages without submitting', async () => {
      req.body = { action: 'continue', checkRisk: 'YES'}
      
      await controller.update(req, res, next)
      expect(service.saveRiskCheck).toHaveBeenCalledWith(req.order, { riskCheck: 'YES'})
      // YES answer in session is not submitted to backend api at this point
      expect(service.submit).not.toHaveBeenCalled()
      expect(res.redirect).toHaveBeenCalledWith(pathFor(paths.INSTALLATION_AND_RISK.RISK_BEHAVIOUR))
    })

    it('saves NO, submits it to the backend api and goes to the check your answers page', async () => {
      req.body = { action: 'continue', checkRisk: 'NO' }

      await controller.update(req, res, next)

      expect(service.saveRiskCheck).toHaveBeenCalledWith(req.order, { riskCheck: 'NO' })
      expect(service.submit).toHaveBeenCalledWith({accessToken: 'fakeUserToken', order: req.order})

      expect(res.redirect).toHaveBeenCalledWith(pathFor(paths.INSTALLATION_AND_RISK.CHECK_YOUR_ANSWERS))
    })

    it('returns to the riskAtAddress page when riskCategory is rejected on submission', async () => {
      const backendErrors: ValidationResult = [{ error: 'Backend says no', field: 'riskCategory' }]
      service.submit.mockResolvedValue(backendErrors)
      req.body = { action: 'continue', checkRisk: 'NO' }

      await controller.update(req, res, next)

      expect(req.flash).toHaveBeenCalledWith('validationErrors', backendErrors)
      expect(res.redirect).toHaveBeenCalledWith(pathFor(paths.INSTALLATION_AND_RISK.RISK_AT_ADDRESS))
    })
  })
})