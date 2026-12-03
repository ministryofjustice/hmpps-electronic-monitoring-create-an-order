import { format } from "date-fns";

export type CvlLicenceCheckModel = {
  cvlLicenceApproval?: string | null
}

const contructModel = (cvlApprovalDate?: string | null): CvlLicenceCheckModel => {
  if (cvlApprovalDate != null) {
    const date = new Date(cvlApprovalDate)
    cvlApprovalDate = format(date, "do MMMM yyyy 'at' h:mma")
    .replace("AM", "am")
    .replace("PM", "pm")
  }
  const model: CvlLicenceCheckModel = {
    cvlLicenceApproval: cvlApprovalDate
  }
  return model
}

export default contructModel
