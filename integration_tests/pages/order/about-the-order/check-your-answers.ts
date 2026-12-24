import paths from '../../../../server/constants/paths'
import CheckYourAnswersPage from '../../checkYourAnswersPage'
import SummaryListComponent from '../../components/summaryListComponent'

export default class AboutTheOrderCheckYourAnswersPage extends CheckYourAnswersPage {
  constructor(heading: string, isOldVersion?: boolean) {
    const path = isOldVersion
      ? paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS_VERSION
      : paths.ABOUT_THE_ORDER.CHECK_YOUR_ANSWERS

    super(heading, path, 'About the order')
  }

  get orderDetailsSection(): SummaryListComponent {
    return new SummaryListComponent('Order details')
  }
}
