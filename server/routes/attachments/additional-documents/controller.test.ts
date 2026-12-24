import type { NextFunction, Request, Response } from 'express'
import { Readable } from 'stream'
import { v4 as uuidv4 } from 'uuid'
import { createInterestedParties, createMonitoringConditions, getMockOrder } from '../../../../test/mocks/mockOrder'
import HmppsAuditClient from '../../../data/hmppsAuditClient'
import RestClient from '../../../data/restClient'
import AttachmentType from '../../../models/AttachmentType'
import { OrderStatusEnum } from '../../../models/Order'
import AttachmentService from '../service'
import AuditService from '../../../services/auditService'
import AttachmentController from './controller'
import { createMockRequest } from '../../../../test/mocks/mockExpress'
import TaskListService from '../../../services/taskListService'
import OrderChecklistService from '../../../services/orderChecklistService'
import OrderChecklistModel from '../../../models/OrderChecklist'
import type { TelemetryService } from '../../../services/telemetryService'

jest.mock('../../../services/auditService')
jest.mock('../../../services/orderService')
jest.mock('../../../data/hmppsAuditClient')
jest.mock('../service')
jest.mock('../../../data/restClient')

const mockId = uuidv4()

describe('AttachmentController', () => {
  let mockAuditClient: jest.Mocked<HmppsAuditClient>
  let mockAuditService: jest.Mocked<AuditService>
  let mockAttachmentService: jest.Mocked<AttachmentService>
  let telemetryService: jest.Mocked<TelemetryService>
  const taskListService = {
    getNextCheckYourAnswersPage: jest.fn(),
    getNextPage: jest.fn(),
  } as unknown as jest.Mocked<TaskListService>
  let controller: AttachmentController
  let req: Request
  let res: Response
  let next: NextFunction
  const mockOrderChecklistService = {
    updateChecklist: jest.fn(),
    getChecklist: jest.fn().mockResolvedValue(OrderChecklistModel.parse({})),
  } as unknown as jest.Mocked<OrderChecklistService>
  beforeEach(() => {
    mockAuditClient = new HmppsAuditClient({
      queueUrl: '',
      enabled: true,
      region: '',
      serviceName: '',
    }) as jest.Mocked<HmppsAuditClient>
    const mockRestClient = new RestClient('cemoApi', {
      url: '',
      timeout: { response: 0, deadline: 0 },
      agent: { timeout: 0 },
    }) as jest.Mocked<RestClient>
    mockAuditService = new AuditService(mockAuditClient) as jest.Mocked<AuditService>
    mockAttachmentService = new AttachmentService(mockRestClient) as jest.Mocked<AttachmentService>
    telemetryService = { trackEvent: jest.fn() } as jest.Mocked<TelemetryService>

    controller = new AttachmentController(
      mockAuditService,
      mockAttachmentService,
      taskListService,
      mockOrderChecklistService,
      telemetryService,
    )

    req = {
      // @ts-expect-error stubbing session
      session: {},
      query: {},
      params: {
        orderId: mockId,
      },
      order: getMockOrder({ id: mockId }),
      user: {
        username: 'fakeUserName',
        token: 'fakeUserToken',
        authSource: 'auth',
      },
      flash: jest.fn(),
    }

    // @ts-expect-error stubbing res.render
    res = {
      locals: {
        user: {
          username: 'fakeUserName',
          token: 'fakeUserToken',
          authSource: 'nomis',
          userId: 'fakeId',
          name: 'fake user',
          displayName: 'fuser',
          userRoles: ['fakeRole'],
          staffId: 123,
        },
        editable: false,
        orderId: mockId,
      },
      redirect: jest.fn(),
      render: jest.fn(),
      set: jest.fn(),
      send: jest.fn(),
      attachment: jest.fn(),
      on: jest.fn(),
      write: jest.fn(),
      off: jest.fn(),
      end: jest.fn(),
      once: jest.fn(),
      emit: jest.fn(),
    }

    next = jest.fn()
  })

  describe('view attachment summary', () => {
    it('should render a view with file names', async () => {
      req.order?.additionalDocuments.push({
        id: '',
        fileName: 'mockLicenceFile.jpeg',
        fileType: AttachmentType.LICENCE,
      })
      req.order?.additionalDocuments.push({
        id: '',
        fileName: 'mockPhotoFile.jpeg',
        fileType: AttachmentType.PHOTO_ID,
      })
      req.order!.orderParameters = {
        havePhoto: true,
      }

      await controller.view(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        'pages/order/attachments/view',
        expect.objectContaining({
          answers: [
            {
              actions: {
                items: [
                  {
                    href: `/order/${mockId}/attachments/licence`,
                    text: 'Change',
                    visuallyHiddenText: '',
                  },
                ],
              },
              key: { text: '' },
              value: {
                html: `<a href="/order/${mockId}/attachments/licence/mockLicenceFile.jpeg" class="govuk-link">mockLicenceFile.jpeg</a>`,
              },
            },
            {
              actions: {
                items: [
                  {
                    href: `/order/${mockId}/attachments/have-photo`,
                    text: 'Change',
                    visuallyHiddenText: '',
                  },
                ],
              },
              key: { text: '' },
              value: { text: 'Yes' },
            },
            {
              actions: {
                items: [
                  {
                    href: `/order/${mockId}/attachments/photo_Id`,
                    text: 'Change',
                    visuallyHiddenText: '',
                  },
                ],
              },
              key: { text: '' },
              value: {
                html: `<a href="/order/${mockId}/attachments/photo_Id/mockPhotoFile.jpeg" class="govuk-link">mockPhotoFile.jpeg</a>`,
              },
            },
          ],
          error: undefined,
        }),
      )
    })

    it('should update checklist status', async () => {
      req.order?.additionalDocuments.push({
        id: '',
        fileName: 'mockLicenceFile.jpeg',
        fileType: AttachmentType.LICENCE,
      })
      req.order?.additionalDocuments.push({
        id: '',
        fileName: 'mockPhotoFile.jpeg',
        fileType: AttachmentType.PHOTO_ID,
      })
      req.order!.orderParameters = {
        havePhoto: true,
      }

      await controller.view(req, res, next)

      expect(mockOrderChecklistService.updateChecklist).toHaveBeenCalledWith(
        `${req.order?.id}-${req.order?.versionId}`,
        'ADDITIONAL_DOCUMENTS',
      )
    })
  })

  describe('view upload file page', () => {
    it('order is submitted, redirect to summary page', async () => {
      req.order!.status = OrderStatusEnum.enum.SUBMITTED
      req.params.fileType = 'licence'
      await controller.uploadFileView(req, res, next)

      expect(res.redirect).toHaveBeenCalledWith(`/order/${req.order?.id}/attachments`)
    })

    it('order is not submitted, render to upload page page', async () => {
      req.params.fileType = 'licence'
      await controller.uploadFileView(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        'pages/order/attachments/edit',
        expect.objectContaining({
          fileType: 'licence',
        }),
      )
    })
  })

  describe('revocation wording', () => {
    it('flags revocation paperwork for a past-dated probation revocation', async () => {
      req.params.fileType = 'licence'
      req.order = getMockOrder({
        id: mockId,
        type: 'REVOCATION',
        interestedParties: createInterestedParties({ notifyingOrganisation: 'PROBATION' }),
        monitoringConditions: createMonitoringConditions({ startDate: '2020-01-01T00:00:00.000Z' }),
      })
      await controller.uploadFileView(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        'pages/order/attachments/edit',
        expect.objectContaining({ revocationPaperwork: true }),
      )
    })

    it('does not flag revocation paperwork for other orders', async () => {
      req.params.fileType = 'licence'
      await controller.uploadFileView(req, res, next)

      expect(res.render).toHaveBeenCalledWith(
        'pages/order/attachments/edit',
        expect.objectContaining({ revocationPaperwork: false }),
      )
    })
  })

  describe('upload', () => {
    it('Service return error, redirect to edit page with error', async () => {
      req.file = {
        filename: '',
        originalname: '',
        encoding: '',
        mimetype: '',
        size: 0,
        stream: new Readable(),
        destination: '',
        fieldname: '',
        path: '',
        buffer: Buffer.from(''),
      }
      mockAttachmentService.uploadAttachment = jest
        .fn()
        .mockReturnValueOnce({ status: null, userMessage: 'Mock Error', developerMessage: null })

      req.params.fileType = 'licence'
      await controller.uploadFile(req, res, next)
      expect(res.render).toHaveBeenCalledWith(
        'pages/order/attachments/edit',
        expect.objectContaining({
          fileType: 'licence',
          error: { text: 'Mock Error' },
        }),
      )
      expect(telemetryService.trackEvent).not.toHaveBeenCalled()
    })

    it('records and rethrows an unexpected upload service error', async () => {
      req.file = {
        filename: 'mockfile.jpeg',
        originalname: '',
        encoding: '',
        mimetype: '',
        size: 0,
        stream: new Readable(),
        destination: '',
        fieldname: '',
        path: '',
        buffer: Buffer.from(''),
      }
      const uploadError = new Error('Upload service unavailable')
      mockAttachmentService.uploadAttachment = jest.fn().mockRejectedValue(uploadError)
      req.params.fileType = 'licence'

      await expect(controller.uploadFile(req, res, next)).rejects.toBe(uploadError)

      expect(telemetryService.trackEvent).toHaveBeenCalledWith('attachment_upload_failure', {
        attachmentType: 'LICENCE',
        reason: 'system_error',
      })
    })

    it('does not record a client error as a system upload failure', async () => {
      req.file = {
        filename: 'mockfile.jpeg',
        originalname: '',
        encoding: '',
        mimetype: '',
        size: 0,
        stream: new Readable(),
        destination: '',
        fieldname: '',
        path: '',
        buffer: Buffer.from(''),
      }
      mockAttachmentService.uploadAttachment = jest
        .fn()
        .mockRejectedValue(Object.assign(new Error('Invalid upload'), { status: 400 }))
      req.params.fileType = 'photo_Id'

      await expect(controller.uploadFile(req, res, next)).rejects.toMatchObject({ status: 400 })

      expect(telemetryService.trackEvent).not.toHaveBeenCalled()
    })

    it('Licence upload successful, log audit redirect to have photo page', async () => {
      req.file = {
        filename: 'mockfile.jpeg',
        originalname: '',
        encoding: '',
        mimetype: '',
        size: 0,
        stream: new Readable(),
        destination: '',
        fieldname: '',
        path: '',
        buffer: Buffer.from(''),
      }
      taskListService.getNextPage = jest.fn().mockReturnValue(`/order/${req.order?.id}/attachments/have-photo`)
      mockAttachmentService.uploadAttachment = jest
        .fn()
        .mockReturnValueOnce({ status: null, userMessage: null, developerMessage: null })

      req.params.fileType = 'licence'
      await controller.uploadFile(req, res, next)
      expect(res.redirect).toHaveBeenCalledWith(`/order/${req.order?.id}/attachments/have-photo`)
      expect(mockAuditService.logAuditEvent).toHaveBeenCalledWith({
        who: 'fakeUserName',
        correlationId: req.order?.id,
        what: 'Upload new attachment : mockfile.jpeg',
      })
    })
  })

  describe('download', () => {
    it('download file and log audit', async () => {
      req.params.filename = 'licence.jpeg'
      mockAttachmentService.downloadAttachment.mockResolvedValue(Readable.from('image'))

      req.params.fileType = 'licence'
      await controller.downloadFile(req, res, next)

      expect(res.attachment).toHaveBeenCalledWith('licence.jpeg')
      expect(mockAuditService.logAuditEvent).toHaveBeenCalledWith({
        who: 'fakeUserName',
        correlationId: req.order?.id,
        what: 'Downloaded attachment : licence.jpeg',
      })
    })
  })

  describe('downloadCvlFile', () => {
    beforeEach(() => {
      req.params.zoneId = '7'
      req.params.filename = 'map.pdf'
      res.setHeader = jest.fn()
    })

    it('streams the CVL file, sets the filename and logs an audit event', async () => {
      const stream = Readable.from('pdf')
      const pipe = jest.spyOn(stream, 'pipe').mockReturnValue(res)
      mockAttachmentService.downloadCvlAttachment.mockResolvedValue({ stream, headers: {} })

      await controller.downloadCvlFile(req, res, next)

      expect(mockAttachmentService.downloadCvlAttachment).toHaveBeenCalledWith({
        accessToken: 'fakeUserToken',
        orderId: mockId,
        zoneId: '7',
      })
      expect(res.attachment).toHaveBeenCalledWith('map.pdf')
      expect(res.setHeader).not.toHaveBeenCalled()
      expect(pipe).toHaveBeenCalledWith(res)
      expect(mockAuditService.logAuditEvent).toHaveBeenCalledWith({
        who: 'fakeUserName',
        correlationId: mockId,
        what: 'Downloaded attachment : map.pdf',
      })
    })

    it('uses the content-disposition header from the API when present', async () => {
      const stream = Readable.from('pdf')
      jest.spyOn(stream, 'pipe').mockReturnValue(res)
      mockAttachmentService.downloadCvlAttachment.mockResolvedValue({
        stream,
        headers: { 'content-disposition': 'attachment; filename="original.pdf"' },
      })

      await controller.downloadCvlFile(req, res, next)

      expect(res.setHeader).toHaveBeenCalledWith('Content-Disposition', 'attachment; filename="original.pdf"')
    })

    it('passes API failures to next and does not log an audit event', async () => {
      const error = new Error('not found')
      mockAttachmentService.downloadCvlAttachment.mockRejectedValue(error)

      await controller.downloadCvlFile(req, res, next)

      expect(next).toHaveBeenCalledWith(error)
      expect(mockAuditService.logAuditEvent).not.toHaveBeenCalled()
    })
  })

  describe('deletion process', () => {
    describe('confirmDeleteLicence', () => {
      it('renders a confirmation page where the user is asked to confirm the request for deletion of their licence', async () => {
        req.params.fileType = 'licence'
        controller.confirmDeleteView(req, res, next)

        expect(res.render).toHaveBeenCalledWith(
          'pages/order/attachments/delete-confirm',
          expect.objectContaining({
            fileType: 'licence',
          }),
        )
      })
    })

    describe('deleteLicence', () => {
      it('deletes the licence and redirects back to attachments page', async () => {
        const mockOrder = getMockOrder()
        req = createMockRequest({ body: { action: 'continue' }, order: mockOrder, flash: jest.fn() })
        mockAttachmentService.deleteAttachment.mockResolvedValue({ ok: true })
        req.params.fileType = 'licence'
        await controller.deleteFile(req, res, next)

        expect(mockAttachmentService.deleteAttachment).toHaveBeenCalledWith({
          accessToken: 'fakeUserToken',
          orderId: mockOrder.id,
          fileType: 'LICENCE',
        })
        expect(mockAuditService.logAuditEvent).toHaveBeenCalledWith({
          who: 'fakeUserName',
          correlationId: req.order?.id,
          what: 'Delete attachment : licence',
        })
        expect(res.redirect).toHaveBeenCalledWith(`/order/${mockOrder.id}/attachments`)
      })
    })

    it('should redirect to the attachments page if the user does not confirm the delete', async () => {
      const mockOrder = getMockOrder()
      req = createMockRequest({ body: { action: 'back' }, order: mockOrder, flash: jest.fn() })
      req.params.fileType = 'licence'
      await controller.deleteFile(req, res, next)

      expect(mockAttachmentService.deleteAttachment).not.toHaveBeenCalled()
      expect(res.redirect).toHaveBeenCalledWith(`/order/${mockOrder.id}/attachments`)
    })

    it('shows an error when it fails to delete the attachment', async () => {
      const mockOrder = getMockOrder()
      req = createMockRequest({ body: { action: 'continue' }, order: mockOrder, flash: jest.fn() })
      mockAttachmentService.deleteAttachment.mockResolvedValue({ ok: false, error: 'mock error message' })
      req.params.fileType = 'licence'
      await controller.deleteFile(req, res, next)

      expect(mockAttachmentService.deleteAttachment).toHaveBeenCalledWith({
        accessToken: 'fakeUserToken',
        orderId: mockOrder.id,
        fileType: 'LICENCE',
      })
      expect(res.redirect).toHaveBeenCalledWith(`/order/${mockOrder.id}/attachments`)
      expect(req.flash).toHaveBeenNthCalledWith(1, 'attachmentDeletionErrors', 'mock error message')
    })
  })
})
