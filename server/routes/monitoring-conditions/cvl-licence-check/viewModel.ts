import { format } from 'date-fns'

export type CvlLicenceCheckModel = {
  cvlLicenceApprovalDateTime?: string | null
}

const contructModel = (cvlApprovalDate?: string | null): CvlLicenceCheckModel => {
  let formattedDate = null
  if (cvlApprovalDate != null) {
    const date = new Date(cvlApprovalDate)
    formattedDate = format(date, "do MMMM yyyy 'at' h:mma").replace('AM', 'am').replace('PM', 'pm')
  }
  const model: CvlLicenceCheckModel = {
    cvlLicenceApprovalDateTime: formattedDate,
  }
  return model
}

export default contructModel
