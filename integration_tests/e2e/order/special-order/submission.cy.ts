import { v4 as uuidv4 } from 'uuid'
import SpecialOrderPage from './specialOrderPage'
import Page from '../../../pages/page'
import OrderTasksPage from '../../../pages/order/summary'

const mockOrderId = uuidv4()

context('Sepcial-order', () => {
  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn', { name: 'john smith', roles: ['ROLE_EM_CEMO__CREATE_ORDER'] })
    cy.task('stubCemoGetOrder', { httpStatus: 200, id: mockOrderId, status: 'IN_PROGRESS' })
    cy.task('stubCemoGetVersions', { httpStatus: 200, versions: [], orderId: mockOrderId })
    cy.signIn()
  })

  it('Should go back to order summary page', () => {
    const page = Page.visit(SpecialOrderPage, { orderId: mockOrderId })
    page.returnToFormButton().click()

    Page.verifyOnPage(OrderTasksPage)
  })
})
