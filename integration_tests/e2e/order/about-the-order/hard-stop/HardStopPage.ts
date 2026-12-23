import AppFormPage from '../../../../pages/appFormPage'
import paths from '../../../../../server/constants/paths'

export default class HardStopPage extends AppFormPage {
  constructor() {
    super(
      'Device wearer is not eligible for the acquisitive crime pathfinder or programme',
      paths.ABOUT_THE_ORDER.HARD_STOP,
    )
  }
}
