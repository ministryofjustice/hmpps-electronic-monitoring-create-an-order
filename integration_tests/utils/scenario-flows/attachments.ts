import Page from '../../pages/page'
import AttachmentSummaryPage from '../../pages/order/attachments/summary'
import UploadPhotoIdPage from '../../pages/order/attachments/uploadPhotoId'
import UploadLicencePage from '../../pages/order/attachments/uploadLicence'
import HavePhotoPage from '../../pages/order/attachments/havePhoto'
import NewDocumentPage from '../../pages/order/attachments/newDocument'

export default function fillInAttachmentDetailsWith({ files, newDocumentPageRequired }): void {
  if (newDocumentPageRequired) {
    const newDocumentPage = Page.verifyOnPage(NewDocumentPage)
    newDocumentPage.form.needNewDocumentField.set('Yes')
    newDocumentPage.form.saveAndContinueButton.click()
  }
  if (files.licence !== undefined) {
    const uploadLicencePage = Page.verifyOnPage(UploadLicencePage)
    uploadLicencePage.form.fillInWith({
      file: files.licence,
    })
    uploadLicencePage.form.saveAndContinueButton.click()
  }

  if (files && files.photoId !== undefined) {
    const havePhotoPage = Page.verifyOnPage(HavePhotoPage)
    havePhotoPage.form.havePhotoField.set('Yes')
    havePhotoPage.form.saveAndContinueButton.click()

    const uploadPhotoIdPage = Page.verifyOnPage(UploadPhotoIdPage)
    uploadPhotoIdPage.form.fillInWith({
      file: files.photoId,
    })
    uploadPhotoIdPage.form.saveAndContinueButton.click()
  } else {
    const havePhotoPage = Page.verifyOnPage(HavePhotoPage)
    havePhotoPage.form.havePhotoField.set('No')
    havePhotoPage.form.saveAndContinueButton.click()
  }

  const attachmentPage = Page.verifyOnPage(AttachmentSummaryPage)

  attachmentPage.backToSummaryButton.click()
}
