import { Request, RequestHandler, Response } from 'express'
import paths from '../../../constants/paths'
import { isValidationResult, ValidationResult } from '../../../models/Validation'
import { convertZodErrorToValidationError } from '../../../utils/validation/errors'
import CheckRiskFormModel, { CheckRiskFormValidator, CheckRiskInput } from './formModel'
import CheckRiskViewModel from './viewModel'
import RiskAtInstallationService from '../riskAtInstallationService'
import { pageForErrors } from '../riskAtInstallationPages'

export default class CheckRiskController {
  constructor(private readonly riskAtInstallationService: RiskAtInstallationService) {}

  view: RequestHandler = async (req: Request, res: Response) => {
    const [submitted] = req.flash('formData') as unknown as CheckRiskInput[]
    const errors = req.flash('validationErrors') as unknown as ValidationResult

    res.render(
      'pages/order/installation-and-risk/check-risk',
      CheckRiskViewModel.construct(req.order!, errors, submitted?.checkRisk),
    )
  }

  update: RequestHandler = async (req: Request, res: Response) => {
    const order = req.order!
    const formData = CheckRiskFormModel.parse(req.body)

    const validation = CheckRiskFormValidator.safeParse(formData)
    const checkRiskPath = paths.INSTALLATION_AND_RISK.CHECK_RISK.replace(':orderId', order.id)

    if (!validation.success) {
      req.flash('formData', formData)
      req.flash('validationErrors', convertZodErrorToValidationError(validation.error))
      res.redirect(checkRiskPath)
      return
    }

    await this.riskAtInstallationService.saveRiskCheck(order, { riskCheck: validation.data.checkRisk })

    if (validation.data.checkRisk === 'NO'){
      // A NO answer skips pages that usually save the riskCheck, so explicitly save/submit it here
      const result = await this.riskAtInstallationService.submit({ accessToken: res.locals.user.token, order })

      if (isValidationResult(result)) {
        const route = pageForErrors(result, order.id) ?? { path: checkRiskPath, errors: result }
        req.flash('validationErrors', route.errors)
        res.redirect(route.path)
        return
      }

      res.redirect(paths.INSTALLATION_AND_RISK.CHECK_YOUR_ANSWERS.replace(':orderId', order.id))
      return
    }

    res.redirect(paths.INSTALLATION_AND_RISK.RISK_BEHAVIOUR.replace(':orderId', order.id))
    return
  }
}
