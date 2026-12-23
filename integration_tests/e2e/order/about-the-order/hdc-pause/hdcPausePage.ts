import paths from '../../../../../server/constants/paths'
import AppFormPage from '../../../../pages/appFormPage'
import HdcPauseComponent from './hdcPauseComponent'

export default class HdcPausePage extends AppFormPage {
  public form = new HdcPauseComponent()

  constructor() {
    super('', paths.ABOUT_THE_ORDER.HDC_PAUSE)
  }
}
