import { stubFor } from './wiremock'

type CreateStubOptions = {
  httpStatus: number
  body: Record<string, unknown> | Record<string, unknown>[]
  searchId: string
}

const stubGetLicenceSummaryByPrisonNumber = (options: CreateStubOptions) =>
  cy.then(() => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/cvl/public/licence-summaries/prison-number/${options.searchId}`,
      },
      response: {
        status: options.httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: options.body,
      },
    })
  })

const stubGetLicenceSummaryByCrn = (options: CreateStubOptions) =>
  cy.then(() =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: `/cvl/public/licence-summaries/crn/${options.searchId}`,
      },
      response: {
        status: options.httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: options.body,
      },
    }),
  )

const stubGetLicenceById = (options: CreateStubOptions) =>
  cy.then(() => {
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/cvl/public/v2/licences/id/${options.searchId}`,
      },
      response: {
        status: options.httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: options.body,
      },
    })
  })

export { stubGetLicenceSummaryByPrisonNumber, stubGetLicenceSummaryByCrn, stubGetLicenceById }
