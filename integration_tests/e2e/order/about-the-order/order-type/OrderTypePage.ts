import paths from '../../../../../server/constants/paths'
import AppFormPage from '../../../../pages/appFormPage'
import OrderTypeComponent from './OrderTypeComponent'

export default class OrderTypePage extends AppFormPage {
  public form = new OrderTypeComponent()

  constructor() {
    super('', paths.ABOUT_THE_ORDER.ORDER_TYPE)
  }
}
