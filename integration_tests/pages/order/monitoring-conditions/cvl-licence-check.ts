import AppFormPage from '../../appFormPage'

import paths from '../../../../server/constants/paths'
import { PageElement } from '../../page'

export default class CvlLicenceCheckPage extends AppFormPage {
  constructor() {
    super('Matching licence found', paths.MONITORING_CONDITIONS.CVL_IMPORT_CHECK, 'Electronic monitoring required')
  }

  get continueButton(): PageElement {
    return cy.get('#main-content > div > div > form > div > button').first()
  }
}
