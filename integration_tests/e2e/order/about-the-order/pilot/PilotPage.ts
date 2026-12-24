import paths from '../../../../../server/constants/paths'
import AppFormPage from '../../../../pages/appFormPage'
import PilotComponent from './PilotComponent'

export default class PilotPage extends AppFormPage {
  public form = new PilotComponent()

  constructor() {
    super('What pathfinder or programme is the device wearer part of?', paths.ABOUT_THE_ORDER.PATHFINDER_PROGRAMME)
  }
}
