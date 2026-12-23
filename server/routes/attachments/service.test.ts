import { Readable } from 'stream'
import RestClient from '../../data/restClient'
import AttachmentService from './service'

jest.mock('../../data/restClient')

describe('Attachment service', () => {
  let mockRestClient: jest.Mocked<RestClient>

  beforeEach(() => {
    mockRestClient = new RestClient('cemoApi', {
      url: '',
      timeout: { response: 0, deadline: 0 },
      agent: { timeout: 0 },
    }) as jest.Mocked<RestClient>
  })

  describe('uploadAttachment', () => {
    it('returns an error when the user does not provide a file for upload', async () => {
      const attachmentService = new AttachmentService(mockRestClient)
      const uploadAttachmentRequestInput = {
        accessToken: 'mockToken',
        orderId: 'mockUid',
        fileType: 'LICENCE',
        file: undefined,
      }

      const response = await attachmentService.uploadAttachment(uploadAttachmentRequestInput)

      expect(mockRestClient.post).not.toHaveBeenCalled()
      expect(response).toEqual({
        status: 400,
        userMessage: 'Upload a licence or court document',
        developerMessage: 'User did not upload a file.',
      })
    })
  })

  describe('downloadCvlAttachment', () => {
    it('streams the raw enforcement zone file with headers', async () => {
      const result = { stream: Readable.from('pdf'), headers: { 'content-type': 'application/pdf' } }
      mockRestClient.streamWithHeaders.mockResolvedValue(result)
      const attachmentService = new AttachmentService(mockRestClient)

      const response = await attachmentService.downloadCvlAttachment({
        accessToken: 'mockToken',
        orderId: 'mockUid',
        zoneId: '7',
      })

      expect(mockRestClient.streamWithHeaders).toHaveBeenCalledWith({
        path: '/api/orders/mockUid/enforcementZone/7/raw',
        token: 'mockToken',
      })
      expect(response).toBe(result)
    })
  })

  describe('updateFileRequired', () => {
    const input = (fileRequired: string, requiredMessage?: string) => ({
      accessToken: 'mockToken',
      orderId: 'mockUid',
      data: { fileRequired, fileType: 'LICENCE' },
      requiredMessage,
    })

    it('asks the user to answer when no option is selected', async () => {
      const attachmentService = new AttachmentService(mockRestClient)

      const result = await attachmentService.updateFileRequired(input(''))

      expect(mockRestClient.put).not.toHaveBeenCalled()
      expect(result).toEqual([{ field: 'fileRequired', error: 'Select Yes if you have a document to upload' }])
    })

    it('uses the caller’s message when no option is selected', async () => {
      const attachmentService = new AttachmentService(mockRestClient)

      const result = await attachmentService.updateFileRequired(input('', 'Select Yes if you need a new document'))

      expect(mockRestClient.put).not.toHaveBeenCalled()
      expect(result).toEqual([{ field: 'fileRequired', error: 'Select Yes if you need a new document' }])
    })

    it('saves the answer', async () => {
      const attachmentService = new AttachmentService(mockRestClient)

      await attachmentService.updateFileRequired(input('yes'))

      expect(mockRestClient.put).toHaveBeenCalledWith({
        path: '/api/orders/mockUid/attachments/file-required',
        data: { fileRequired: true, fileType: 'LICENCE' },
        token: 'mockToken',
      })
    })
  })
})
