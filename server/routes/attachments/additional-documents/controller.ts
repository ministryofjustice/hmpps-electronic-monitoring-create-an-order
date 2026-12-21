import { NextFunction, Request, RequestHandler, Response } from 'express'
import { AttachmentService, AuditService } from '../../../services'
import AttachmentType from '../../../models/AttachmentType'
import paths from '../../../constants/paths'
import TaskListService, { PAGES, Page } from '../../../services/taskListService'
import createViewModel from './viewModel'
import OrderChecklistService from '../../../services/orderChecklistService'
import { formatDateTime } from '../../../utils/dateTime'
import usesRevocationPaperwork from '../../../utils/order/revocationPaperwork'
import { TelemetryService } from '../../../services/telemetryService'
import { SanitisedError } from '../../../sanitisedError'
import { ErrorResponse } from '../../../models/ErrorResponse'

export default class AttachmentsController {
  constructor(
    private readonly auditService: AuditService,
    private readonly attachmentService: AttachmentService,
    private readonly taskListService: TaskListService,
    private readonly checklistService: OrderChecklistService,
    private readonly telemetryService: TelemetryService,
  ) {}

  uploadFile: RequestHandler = async (req: Request, res: Response) => {
    const orderId = req.params.orderId as string
    const fileType = req.params.fileType as string
    const attachment = req.file as Express.Multer.File

    let error: ErrorResponse
    try {
      error = await this.attachmentService.uploadAttachment({
        accessToken: res.locals.user.token,
        orderId,
        fileType: fileType.toUpperCase(),
        file: attachment,
      })
    } catch (uploadError) {
      const { status } = uploadError as SanitisedError
      const attachmentType = fileType.toUpperCase()
      if ((status === undefined || status >= 500) && (attachmentType === 'LICENCE' || attachmentType === 'PHOTO_ID')) {
        this.telemetryService.trackEvent('attachment_upload_failure', {
          attachmentType,
          reason: 'system_error',
        })
      }
      throw uploadError
    }

    if (error.userMessage != null) {
      res.render(`pages/order/attachments/edit`, {
        orderId,
        fileType: fileType.toLocaleLowerCase(),
        revocationPaperwork: usesRevocationPaperwork(req.order!),
        error: { text: error.userMessage },
      })
    } else {
      const currentPage = this.getCurrentPage(fileType.toUpperCase() as AttachmentType)
      res.redirect(this.taskListService.getNextPage(currentPage, req.order!))
      this.auditService.logAuditEvent({
        who: res.locals.user.username,
        correlationId: orderId,
        what: `Upload new attachment : ${attachment.filename}`,
      })
    }
  }

  getCurrentPage = (attachmentType: AttachmentType): Page => {
    switch (attachmentType) {
      case AttachmentType.LICENCE:
        return PAGES.licenceUpload
      case AttachmentType.PHOTO_ID:
      default:
        return PAGES.photoUpload
    }
  }

  uploadFileView: RequestHandler = async (req: Request, res: Response) => {
    const fileType = req.params.fileType as string
    const order = req.order!

    if (order.status === 'SUBMITTED') {
      res.redirect(`/order/${order.id}/attachments`)
    } else {
      res.render(`pages/order/attachments/edit`, {
        orderId: order.id,
        fileType: fileType.toLocaleLowerCase(),
        revocationPaperwork: usesRevocationPaperwork(order),
      })
    }
  }

  downloadFile: RequestHandler = async (req: Request, res: Response) => {
    const orderId = req.params.orderId as string
    const fileType = req.params.fileType as string
    const filename = req.params.filename as string
    await this.attachmentService
      .downloadAttachment({ accessToken: res.locals.user.token, orderId, fileType: fileType.toUpperCase() })
      .then(data => {
        res.attachment(filename)
        data.pipe(res)
      })
    this.auditService.logAuditEvent({
      who: res.locals.user.username,
      correlationId: orderId,
      what: `Downloaded attachment : ${filename}`,
    })
  }

  downloadCvlFile: RequestHandler = async (req: Request, res: Response, next: NextFunction) => {
    const orderId = req.params.orderId as string
    const zoneId = req.params.zoneId as string
    const filename = req.params.filename as string
    try {
      const { stream, headers } = await this.attachmentService.downloadCvlAttachment({
        accessToken: res.locals.user.token,
        orderId,
        zoneId,
      })
      res.attachment(filename)
      if (headers['content-disposition']) {
        res.setHeader('Content-Disposition', headers['content-disposition'])
      }
      stream.pipe(res)
    } catch (error) {
      next(error)
      return
    }
    this.auditService.logAuditEvent({
      who: res.locals.user.username,
      correlationId: orderId,
      what: `Downloaded attachment : ${filename}`,
    })
  }

  confirmDeleteView: RequestHandler = async (req: Request, res: Response) => {
    const fileType = req.params.fileType as string
    const order = req.order!

    res.render('pages/order/attachments/delete-confirm', {
      orderId: order.id,
      fileType: fileType.toLocaleLowerCase().replace('_', ' '),
    })
  }

  deleteFile: RequestHandler = async (req: Request, res: Response) => {
    const fileType = req.params.fileType as string
    const order = req.order!
    const { action } = req.body

    if (action === 'continue') {
      const result = await this.attachmentService.deleteAttachment({
        orderId: order.id,
        accessToken: res.locals.user.token,
        fileType: fileType.toUpperCase(),
      })

      if (result.ok) {
        this.auditService.logAuditEvent({
          who: res.locals.user.username,
          correlationId: order.id,
          what: `Delete attachment : ${fileType}`,
        })
      } else {
        req.flash('attachmentDeletionErrors', result.error)
      }
    }
    res.redirect(paths.ATTACHMENT.BASE_URL.replace(':orderId', order.id))
  }

  view: RequestHandler = async (req: Request, res: Response) => {
    const order = req.order!
    const error = req.flash('attachmentDeletionErrors')

    const answers = createViewModel(order, res.locals.content)
    this.checklistService.updateChecklist(`${order.id}-${order.versionId}`, 'ADDITIONAL_DOCUMENTS')
    res.render(`pages/order/attachments/view`, {
      answers,
      error: error && error.length > 0 ? error[0] : undefined,
      submittedDate: order.fmsResultDate ? formatDateTime(order.fmsResultDate) : undefined,
      orderId: order.id,
    })
  }
}
