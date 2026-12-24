import { Request, RequestHandler, Response } from 'express'
import { z } from 'zod'
import { Page } from '../services/auditService'
import { AuditService, OrderSearchService } from '../services'
import { constructSearchViewModel, constructListViewModel, OrderSearchViewModel } from '../models/form-data/search'
import logger from '../../logger'
import {
  getTabsForCohort,
  getViewsForCohort as getTabViewsForCohort,
  ListOrdersQueryParser,
  OrderListView,
} from '../models/form-data/OrderListView'

const SearchOrderFormDataParser = z.object({
  searchTerm: z.string().nullable().optional(),
})

const IsPrisonOrYouthUser = (res: Response): boolean => {
  const cohort = res.locals.user.cohort?.cohort
  return cohort === 'PRISON'
}

export default class OrderSearchController {
  constructor(
    private readonly auditService: AuditService,
    private readonly orderSearchService: OrderSearchService,
  ) {}

  home: RequestHandler = async (req: Request, res: Response) => {
    const cohort = res.locals.user.cohort?.cohort
    if (cohort === 'PROBATION') {
      res.redirect('/search')
      return
    }
    res.redirect('/drafts')
  }

  list: RequestHandler = async (req: Request, res: Response) => {
    await this.auditService.logPageView(Page.ORDER_SEARCH_PAGE, {
      who: res.locals.user.username,
      correlationId: req.id,
    })
    const cohort = res.locals.user.cohort?.cohort
    const isPrisonOrYouthUser = IsPrisonOrYouthUser(res)
    const availableTabViews: OrderListView[] = getTabViewsForCohort(cohort)
    const { view: requestedView, page, size } = ListOrdersQueryParser.parse(req.query)
    // If avaialable tabs plus failed to submit contain the requested view, use it; otherwise, fall back to My Orders
    const view = [...availableTabViews, 'FAILED_ORDERS'].includes(requestedView)
      ? this.getListView(requestedView, cohort)
      : availableTabViews[0]
    // If avaialable tabs contain the requested view, use it as the active tab; otherwise, fall back to My Orders
    const activeTab = availableTabViews.includes(requestedView) ? requestedView : availableTabViews[0]
    const tabs = getTabsForCohort(activeTab, cohort)
    try {
      const orders = await this.orderSearchService.listOrders({ accessToken: res.locals.user.token }, view, page, size)

      res.render('pages/index', {
        tabs,
        ...constructListViewModel(orders, requestedView, isPrisonOrYouthUser),
      })
    } catch (e) {
      logger.warn(`List orders ${e} `)
      res.render('pages/index', {
        tabs,
        ...constructListViewModel({ content: [], page, size, hasNext: false }, view, isPrisonOrYouthUser),
      })
    }
  }

  private getListView(view: OrderListView, cohort?: string): OrderListView {
    if (view === 'MY_TEAM') {
      if (cohort === 'PRISON') {
        return 'PRISON_ORDERS'
      }
      if (cohort === 'HOME_OFFICE') {
        return 'HOME_OFFICE_ORDERS'
      }
    }
    return view
  }

  search: RequestHandler = async (req: Request, res: Response) => {
    const formData = SearchOrderFormDataParser.parse(req.query)

    const cohort = res.locals.user.cohort?.cohort
    const tabs = getTabsForCohort('SEARCH', cohort)

    if (formData.searchTerm === undefined || formData.searchTerm === null) {
      const model: OrderSearchViewModel = {
        orders: [],
      }
      res.render('pages/search', { tabs, ...model })
      return
    }

    if (formData.searchTerm.trim() === '') {
      const model: OrderSearchViewModel = {
        orders: [],
        emptySearch: true,
      }
      res.render('pages/search', { tabs, ...model })
      return
    }

    const orders = await this.orderSearchService.searchOrders({
      accessToken: res.locals.user.token,
      searchTerm: formData.searchTerm,
    })

    const model = constructSearchViewModel(orders, formData.searchTerm)
    if (orders.length === 0) {
      model.searchTerm = formData.searchTerm
      model.noResults = true
    }

    res.render('pages/search', { tabs, ...model })
  }
}
