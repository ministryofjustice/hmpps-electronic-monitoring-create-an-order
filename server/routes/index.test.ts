import type { Express } from 'express'
import request from 'supertest'
import { v4 as uuidv4 } from 'uuid'
import { createAddress, getMockOrder, getMockSubmittedOrder } from '../../test/mocks/mockOrder'
import HmppsAuditClient from '../data/hmppsAuditClient'
import RestClient from '../data/restClient'
import { SanitisedError } from '../sanitisedError'
import AuditService, { Page } from '../services/auditService'
import DeviceWearerService from './about-the-device-wearer/device-wearer/service'
import OrderSearchService from '../services/orderSearchService'
import OrderService from '../services/orderService'
import { appWithAllRoutes, flashProvider, probationUser, unauthorisedUser, user } from './testutils/appSetup'
import TaskListService from '../services/taskListService'
import OrderChecklistService from '../services/orderChecklistService'
import OrderChecklistModel from '../models/OrderChecklist'
import FeatureFlagService from '../services/featureFlagService'
import SectionsService from '../services/sectionsService'
import StatusUpdateService from './status-updates/service'
import DeviceWearerSearchResultsService from './about-the-device-wearer/device-wearer-search-results/service'
import paths from '../constants/paths'

jest.mock('../services/auditService')
jest.mock('../services/orderService')
jest.mock('../services/orderSearchService')
jest.mock('./about-the-device-wearer/device-wearer/service')
jest.mock('../data/hmppsAuditClient')
jest.mock('../data/restClient')

const hmppsAuditClient = new HmppsAuditClient({
  queueUrl: '',
  enabled: true,
  region: '',
  serviceName: '',
}) as jest.Mocked<HmppsAuditClient>
const restClient = new RestClient('cemoApi', {
  url: '',
  timeout: { response: 0, deadline: 0 },
  agent: { timeout: 0 },
}) as jest.Mocked<RestClient>
const auditService = new AuditService(hmppsAuditClient) as jest.Mocked<AuditService>
const orderSearchService = new OrderSearchService(restClient) as jest.Mocked<OrderSearchService>
const orderService = new OrderService(restClient) as jest.Mocked<OrderService>
const deviceWearerService = new DeviceWearerService(restClient) as jest.Mocked<DeviceWearerService>
const mockOrderChecklistService = {
  setSectionCheckStatus: jest.fn(),
  getChecklist: jest.fn(),
} as unknown as jest.Mocked<OrderChecklistService>
const taskListService = new TaskListService()
const sectionService = {
  checkBlankVariationOrNewOrder: jest.fn().mockReturnValue(true),
  getSectionsForOrder: jest.fn().mockReturnValue([]),
} as unknown as jest.Mocked<SectionsService>
const featureFlagService = {
  isEnabled: jest.fn().mockResolvedValue(true),
  getVariantMessage: jest.fn().mockResolvedValue(''),
} as unknown as jest.Mocked<FeatureFlagService>
const deviceWearerSearchResultsService = {
  getSearchResult: jest.fn().mockResolvedValue({ fullName: null, dateOfBirth: null }),
  confirmSearchResult: jest.fn(),
  hasSearchMatch: jest.fn().mockReturnValue(false),
  getDisplayDateOfBirth: jest.fn().mockReturnValue(''),
} as unknown as jest.Mocked<DeviceWearerSearchResultsService>
const mockSubmittedOrder = getMockSubmittedOrder()
const mockDraftOrder = getMockOrder()

const mock500Error: SanitisedError = {
  message: 'Internal Server Error',
  name: 'InternalServerError',
  stack: '',
  status: 500,
}

const mock404Error: SanitisedError = {
  message: 'Not Found',
  name: 'Not Found',
  stack: '',
  status: 404,
}

describe('authorised user', () => {
  let app: Express
  let statusUpdateService: jest.Mocked<StatusUpdateService>

  beforeEach(() => {
    statusUpdateService = {
      getStatusUpdates: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<StatusUpdateService>
    app = appWithAllRoutes({
      services: {
        auditService,
        orderService,
        telemetryService: { trackEvent: jest.fn() },
        deviceWearerService,
        orderSearchService,
        taskListService,
        sectionService,
        orderChecklistService: mockOrderChecklistService,
        deviceWearerSearchResultsService,
        featureFlagService,
        statusUpdateService,
      },
      userSupplier: () => user,
    })
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  describe('GET /', () => {
    it('should redirect to the order search page', () => {
      auditService.logPageView.mockResolvedValue()
      orderSearchService.listOrders.mockResolvedValue({
        content: [],
        page: 0,
        size: 20,
        hasNext: false,
      })

      return request(app)
        .get('/')
        .expect(302)
        .expect('Location', '/drafts')
        .then(redirect =>
          request(app)
            .get(redirect.headers.location)
            .expect(200)
            .expect('Content-Type', /html/)
            .expect(res => {
              expect(res.text).toContain('Electronic Monitoring Order (EMO) forms')
              expect(res.text).toContain('My forms')
            }),
        )
    })
  })

  describe('GET /drafts', () => {
    it('should render order search page', () => {
      auditService.logPageView.mockResolvedValue()
      orderSearchService.listOrders.mockResolvedValue({
        content: [],
        page: 0,
        size: 20,
        hasNext: false,
      })

      return request(app)
        .get('/drafts')
        .expect('Content-Type', /html/)
        .expect(res => {
          expect(res.text).toContain('Electronic Monitoring Order (EMO) forms')
          expect(auditService.logPageView).toHaveBeenCalledWith(Page.ORDER_SEARCH_PAGE, {
            who: user.username,
            correlationId: expect.any(String),
          })
        })
    })

    it('should render the order search page with no results if there is an error', () => {
      auditService.logPageView.mockResolvedValue()
      orderSearchService.listOrders.mockRejectedValue(mock500Error)

      return request(app)
        .get('/drafts')
        .expect('Content-Type', /html/)
        .expect(res => {
          expect(res.text).toContain('Electronic Monitoring Order (EMO) forms')
          expect(res.text).toContain('You have no draft or returned forms')
          expect(auditService.logPageView).toHaveBeenCalledWith(Page.ORDER_SEARCH_PAGE, {
            who: user.username,
            correlationId: expect.any(String),
          })
        })
    })
  })

  describe('GET /search', () => {
    it('renders returned orders with a red tag', () => {
      orderSearchService.searchOrders.mockResolvedValue([getMockOrder({ status: 'REJECTED' })])

      return request(app)
        .get('/search?searchTerm=Returned')
        .expect(200)
        .expect(res => {
          expect(res.text).toMatch(/govuk-tag--red[^>]*>Returned<\/strong>/)
        })
    })

    it('should render order search page', () => {
      auditService.logPageView.mockResolvedValue()
      orderSearchService.searchOrders.mockResolvedValue([mockSubmittedOrder])

      return request(app)
        .get(`/search`)
        .expect('Content-Type', /html/)
        .expect(res => {
          expect(res.text).toContain('Search for a form')
        })
    })
  })

  describe('GET /order/:orderId/summary', () => {
    it('should render order summary page', async () => {
      auditService.logPageView.mockResolvedValue()
      orderService.getOrder.mockResolvedValue(mockSubmittedOrder)
      orderService.getVersionInformations.mockResolvedValue([])
      mockOrderChecklistService.getChecklist.mockResolvedValue(OrderChecklistModel.parse({}))
      return request(app)
        .get(`/order/${mockSubmittedOrder.id}/summary`)
        .expect('Content-Type', /html/)
        .expect(res => {
          expect(res.text).toContain('Electronic Monitoring application form')
        })
    })
  })

  it.each(['/order/:orderId/summary', '/order/:orderId/return-reasons'])(
    'shows an error when status history cannot be loaded on %s',
    async path => {
      orderService.getOrder.mockResolvedValue(mockSubmittedOrder)
      orderService.getVersionInformations.mockResolvedValue([])
      statusUpdateService.getStatusUpdates.mockRejectedValue(new Error('Status history unavailable'))

      await request(app).get(path.replace(':orderId', mockSubmittedOrder.id)).expect(500)
    },
  )

  describe('viewing returned order sections', () => {
    it.each([
      paths.ABOUT_THE_DEVICE_WEARER.CHECK_YOUR_ANSWERS,
      paths.CONTACT_INFORMATION.CHECK_YOUR_ANSWERS,
      paths.INTEREST_PARTIES.CHECK_YOUR_ANSWERS,
      paths.INSTALLATION_AND_RISK.CHECK_YOUR_ANSWERS,
      paths.MONITORING_CONDITIONS.CHECK_YOUR_ANSWERS,
    ])('does not render change or delete links on %s', async path => {
      const order = getMockOrder({
        status: 'REJECTED',
        isOwner: true,
        addresses: [
          createAddress({ addressType: 'PRIMARY', addressLine1: 'First address' }),
          createAddress({ addressType: 'SECONDARY', addressLine1: 'Second address' }),
        ],
      })
      orderService.getOrder.mockResolvedValue(order)
      sectionService.checkBlankVariationOrNewOrder.mockResolvedValue(false)

      await request(app)
        .get(path.replace(':orderId', order.id))
        .expect(200)
        .expect(res => {
          expect(res.text).not.toMatch(/>\s*(Change|Delete)\s*(<span|<\/a>)/)
        })
    })
  })

  describe('GET /order/:orderId/about-the-device-wearer', () => {
    it('should render device wearer page', () => {
      auditService.logPageView.mockResolvedValue()
      orderService.getOrder.mockResolvedValue(mockSubmittedOrder)
      flashProvider.mockReturnValue([])

      return request(app)
        .get(`/order/${mockSubmittedOrder.id}/about-the-device-wearer`)
        .expect('Content-Type', /html/)
        .expect(res => {
          expect(res.text).toContain('About the device wearer')
        })
    })
  })

  describe('GET /order/:orderId/about-the-device-wearer/:identifyNumber/device-wearer-search-results', () => {
    it('should render device wearer search results page', () => {
      auditService.logPageView.mockResolvedValue()
      orderService.getOrder.mockResolvedValue(mockSubmittedOrder)
      flashProvider.mockReturnValue([])
      deviceWearerSearchResultsService.getSearchResult.mockResolvedValue({
        fullName: 'Ermintrude Jones',
        dateOfBirth: '1974-01-19T00:00:00Z',
      })
      deviceWearerSearchResultsService.hasSearchMatch.mockReturnValue(true)
      deviceWearerSearchResultsService.getDisplayDateOfBirth.mockReturnValue('19 January 1974')

      return request(app)
        .get(`/order/${mockSubmittedOrder.id}/about-the-device-wearer/nomis/device-wearer-search-results`)
        .query({ searchedIdentifier: 'A1234BC' })
        .expect('Content-Type', /html/)
        .expect(res => {
          expect(res.text).toContain('About the device wearer')
        })
    })
  })

  describe('GET /order/:orderId/contact-information/contact-details', () => {
    it('should render contact details page', () => {
      auditService.logPageView.mockResolvedValue()
      orderService.getOrder.mockResolvedValue(mockSubmittedOrder)
      flashProvider.mockReturnValue([])

      return request(app)
        .get(`/order/${mockSubmittedOrder.id}/contact-information/contact-details`)
        .expect('Content-Type', /html/)
        .expect(res => {
          expect(res.text).toContain('About the device wearer')
        })
    })
  })

  describe('POST /order/:orderId/submit', () => {
    it('should submit a draft order and redirect to the success page', () => {
      orderService.getOrder.mockResolvedValue(mockDraftOrder)
      orderService.submitOrder.mockResolvedValue({ submitted: true, data: mockDraftOrder })

      return request(app)
        .post(`/order/${mockDraftOrder.id}/submit`)
        .expect(302)
        .expect('Location', `/order/${mockDraftOrder.id}/submit/success`)
    })

    it('should not submit an already submitted order and redirect to the summary page', () => {
      orderService.getOrder.mockResolvedValue(mockSubmittedOrder)
      orderService.submitOrder.mockResolvedValue({
        submitted: false,
        type: 'alreadySubmitted',
        error: 'This order has already been submitted',
      })

      return request(app)
        .post(`/order/${mockSubmittedOrder.id}/submit`)
        .expect(302)
        .expect('Location', `/order/${mockSubmittedOrder.id}/summary`)
    })
  })

  describe('GET /cookies', () => {
    it('should render a successful cookies page', () => {
      return request(app)
        .get('/ocookies')
        .expect('Content-Type', /html/)
        .expect(res => {
          expect(res.text).toContain('Cookies')
        })
    })
  })

  describe('GET /accessibility', () => {
    it('should render a successful accessibility page', () => {
      return request(app)
        .get('/accessibility')
        .expect('Content-Type', /html/)
        .expect(res => {
          expect(res.text).toContain('Accessibility statement')
        })
    })
  })
})

describe('versioned order pages', () => {
  let app: Express
  const mockVersionId = uuidv4()

  beforeEach(() => {
    app = appWithAllRoutes({
      services: {
        auditService,
        orderService,
        deviceWearerService,
        orderSearchService,
        taskListService,
        sectionService,
        orderChecklistService: mockOrderChecklistService,
      },
      userSupplier: () => user,
    })

    auditService.logPageView.mockResolvedValue()
    flashProvider.mockReturnValue([])
    orderService.getOrder.mockResolvedValue(mockSubmittedOrder)
    orderService.getVersion.mockResolvedValue(mockSubmittedOrder)
    orderService.getVersionInformations.mockResolvedValue([])
    mockOrderChecklistService.getChecklist.mockResolvedValue(OrderChecklistModel.parse({}))
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  // Each feature router is mounted on both its BASE_URL and BASE_URL_VERSION, so `:versionId` is
  // captured alongside `:orderId` and the historic version is loaded rather than the latest order.
  describe.each([
    'about-the-device-wearer/check-your-answers',
    'contact-information/check-your-answers',
    'installation-and-risk/check-your-answers',
    'monitoring-conditions/check-your-answers',
    'interest-parties/check-your-answers',
    'attachments',
    'attachments/download/7/map.pdf',
    'summary',
  ])('GET /order/:orderId/version/:versionId/%s', page => {
    it('should load the requested version rather than the current order', async () => {
      await request(app).get(`/order/${mockSubmittedOrder.id}/version/${mockVersionId}/${page}`)

      expect(orderService.getVersion).toHaveBeenCalledWith({
        accessToken: user.token,
        orderId: mockSubmittedOrder.id,
        versionId: mockVersionId,
      })
      expect(orderService.getOrder).not.toHaveBeenCalled()
    })
  })

  describe.each([
    'about-the-device-wearer',
    'about-the-device-wearer/check-your-answers',
    'contact-information/check-your-answers',
    'installation-and-risk/check-your-answers',
    'monitoring-conditions/check-your-answers',
    'about-the-order/check-your-answers',
    'about-the-order/order-type-description/order-type',
    'interest-parties/check-your-answers',
    'interest-parties/responsible-organisation',
    'attachments',
    'attachments/download/7/map.pdf',
    'summary',
  ])('GET /order/:orderId/%s', page => {
    it('should load the current order', async () => {
      await request(app).get(`/order/${mockSubmittedOrder.id}/${page}`)

      expect(orderService.getOrder).toHaveBeenCalledWith({
        accessToken: user.token,
        orderId: mockSubmittedOrder.id,
      })
      expect(orderService.getVersion).not.toHaveBeenCalled()
    })
  })
})

describe('Order Not Found', () => {
  let app: Express
  const mockId = uuidv4()

  beforeEach(() => {
    app = appWithAllRoutes({
      services: {
        auditService,
        orderService,
        deviceWearerService,
        orderSearchService,
        orderChecklistService: mockOrderChecklistService,
        deviceWearerSearchResultsService,
      },
      userSupplier: () => user,
    })

    orderService.getOrder.mockRejectedValue(mock404Error)
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  describe.each<[string, 'get' | 'post', string]>([
    ['GET /order/:orderId/summary', 'get', `/order/${mockId}/summary`],
    ['GET /order/:orderId/delete', 'get', `/order/${mockId}/delete`],
    ['POST /order/:orderId/summary', 'post', `/order/${mockId}/delete`],
    ['GET /order/:orderId/about-the-device-wearer', 'get', `/order/${mockId}/about-the-device-wearer`],
    ['POST /order/:orderId/about-the-device-wearer', 'post', `/order/${mockId}/about-the-device-wearer`],
    [
      'GET /order/:orderId/about-the-device-wearer/:identifyNumber/device-wearer-search-results',
      'get',
      `/order/${mockId}/about-the-device-wearer/nomis/device-wearer-search-results`,
    ],
    [
      'POST /order/:orderId/about-the-device-wearer/:identifyNumber/device-wearer-search-results',
      'post',
      `/order/${mockId}/about-the-device-wearer/nomis/device-wearer-search-results`,
    ],
    [
      'GET /order/:orderId/contact-information/contact-details',
      'get',
      `/order/${mockId}/contact-information/contact-details`,
    ],
  ])('%s', (_, method, path) => {
    it('should render a 404 if the order is not found', () => {
      return request(app)
        [method](path)
        .expect(404)
        .expect(res => {
          expect(res.text).toContain('Page not found')
        })
    })
  })
})

describe('unauthorised user', () => {
  let app: Express

  beforeEach(() => {
    app = appWithAllRoutes({
      services: {
        auditService,
        orderService,
        deviceWearerService,
        orderSearchService,
        deviceWearerSearchResultsService,
      },
      userSupplier: () => unauthorisedUser,
    })
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  describe.each<[string, 'get' | 'post', string]>([
    ['GET /', 'get', '/'],
    ['GET /order/delete/success', 'get', '/order/delete/success'],
    ['GET /order/delete/failed', 'get', '/order/delete/failed'],
    ['GET /order/:orderId/summary', 'get', '/order/123456789/summary'],
    ['GET /order/:orderId/delete', 'get', '/order/123456789/delete'],
    [
      'GET /order/:orderId/attachments/download/:zoneId/:filename',
      'get',
      '/order/123456789/attachments/download/7/map.pdf',
    ],
    ['POST /order/:orderId/summary', 'post', '/order/123456789/delete'],
    ['GET /order/:orderId/about-the-device-wearer', 'get', '/order/123456789/about-the-device-wearer'],
    ['POST /order/:orderId/about-the-device-wearer', 'post', '/order/123456789/about-the-device-wearer'],
    [
      'GET /order/:orderId/about-the-device-wearer/:identifyNumber/device-wearer-search-results',
      'get',
      '/order/123456789/about-the-device-wearer/nomis/device-wearer-search-results',
    ],
    [
      'POST /order/:orderId/about-the-device-wearer/:identifyNumber/device-wearer-search-results',
      'post',
      '/order/123456789/about-the-device-wearer/nomis/device-wearer-search-results',
    ],
    [
      'GET /order/:orderId/contact-information/contact-details',
      'get',
      '/order/123456789/contact-information/contact-details',
    ],
  ])('%s', (_, method, path) => {
    it('should redirect to authError', () => {
      return request(app)[method](path).expect(302).expect('Location', '/authError')
    })
  })
})

describe('authorised probation user', () => {
  let app: Express

  beforeEach(() => {
    app = appWithAllRoutes({
      services: {
        auditService,
        orderService,
        deviceWearerService,
        orderSearchService,
        taskListService,
        sectionService,
        orderChecklistService: mockOrderChecklistService,
        deviceWearerSearchResultsService,
      },
      userSupplier: () => probationUser,
    })
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  describe('GET /', () => {
    it('should return the search page', () => {
      auditService.logPageView.mockResolvedValue()
      orderSearchService.listOrders.mockResolvedValue({
        content: [],
        page: 0,
        size: 20,
        hasNext: false,
      })

      return request(app)
        .get('/')
        .expect(302)
        .expect('Location', '/search')
        .then(redirect =>
          request(app)
            .get(redirect.headers.location)
            .expect(200)
            .expect('Content-Type', /html/)
            .expect(res => {
              expect(res.text).toContain('Electronic Monitoring Order (EMO) forms')
              expect(res.text).toContain('Search for a form')
            }),
        )
    })
  })
})
