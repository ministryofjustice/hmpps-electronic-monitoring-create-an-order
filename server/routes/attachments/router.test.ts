import express from 'express'
import request from 'supertest'
import { type Services } from '../../services'
import paths from '../../constants/paths'
import createAttachmentRouter from './router'

const mockDownloadFile = jest.fn((req, res) => res.status(200).send('download-file'))
const mockDownloadCvlFile = jest.fn((req, res) =>
  res.status(200).send(`cvl:${req.params.zoneId}:${req.params.filename}`),
)

jest.mock('./additional-documents/controller', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    view: jest.fn(),
    uploadFileView: jest.fn(),
    uploadFile: jest.fn(),
    downloadFile: mockDownloadFile,
    downloadCvlFile: mockDownloadCvlFile,
  })),
}))

describe('createAttachmentRouter', () => {
  const app = express()
  app.use(
    paths.ATTACHMENT.BASE_URL,
    createAttachmentRouter(
      {} as Pick<
        Services,
        'attachmentService' | 'taskListService' | 'auditService' | 'orderChecklistService' | 'telemetryService'
      >,
    ),
  )

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('routes CVL downloads to the CVL handler', async () => {
    await request(app).get('/order/123/attachments/download/7/map.pdf').expect(200, 'cvl:7:map.pdf')

    expect(mockDownloadFile).not.toHaveBeenCalled()
  })

  it('routes licence and photo downloads to the standard handler', async () => {
    await request(app).get('/order/123/attachments/licence/licence.pdf').expect(200, 'download-file')

    expect(mockDownloadCvlFile).not.toHaveBeenCalled()
  })

  it('does not route CVL downloads with a non-numeric zone id', async () => {
    await request(app).get('/order/123/attachments/download/abc/map.pdf').expect(404)

    expect(mockDownloadCvlFile).not.toHaveBeenCalled()
  })
})
