import paths from '../../../../../server/constants/paths'
import AppFormPage from '../../../../pages/appFormPage'
import OffenceType from './OffenceTypeComponent'

export default class OffenceTypePage extends AppFormPage {
  public form = new OffenceType()

  constructor() {
    super('What type of acquisitive crime offence did the device wearer commit?', paths.ABOUT_THE_ORDER.OFFENCE_TYPE)
  }
}
