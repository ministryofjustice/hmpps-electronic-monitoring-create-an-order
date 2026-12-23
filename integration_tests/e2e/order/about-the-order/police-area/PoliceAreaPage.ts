import paths from '../../../../../server/constants/paths'
import AppFormPage from '../../../../pages/appFormPage'
import PoliceArea from './PoliceAreaComponent'

export default class PoliceAreaPage extends AppFormPage {
  public form = new PoliceArea()

  constructor() {
    super("Which police force area is the device wearer's release address in?", paths.ABOUT_THE_ORDER.POLICE_AREA)
  }
}
