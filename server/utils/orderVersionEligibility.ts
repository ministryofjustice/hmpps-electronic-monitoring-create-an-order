import { Order } from '../models/Order'
import isVariationType from './order/isVariationType'

type OrderStatusUpdate = NonNullable<Order['statusUpdates']>[number]

export const ORDER_CHANGE_STATUS_CHANGED_MESSAGE =
  'The status of this form has changed. Check its current status before making changes.'

const getLatestCurrentVersionStatusUpdate = (order: Order): OrderStatusUpdate | undefined =>
  order.statusUpdates
    ?.filter(statusUpdate => statusUpdate.versionId === order.versionId)
    .reduce<OrderStatusUpdate | undefined>((latest, statusUpdate) => {
      if (!latest || Date.parse(statusUpdate.datetimeOfStatusChange) > Date.parse(latest.datetimeOfStatusChange)) {
        return statusUpdate
      }
      return latest
    }, undefined)

export const isAcceptedOrderForChange = (order: Order): boolean =>
  order.canAmend && order.status === 'SUBMITTED' && getLatestCurrentVersionStatusUpdate(order)?.status === 'ACCEPTED'

export const shouldShowServiceRequestTypeQuestions = (order: Order): boolean => {
  const { startDate } = order.monitoringConditions
  const isRejectedVariation =
    isVariationType(order.amendmentSourceType ?? order.type) &&
    (order.status === 'REJECTED' ||
      (order.status === 'SUBMITTED' && getLatestCurrentVersionStatusUpdate(order)?.status === 'REJECTED'))

  return (
    order.canAmend &&
    (isAcceptedOrderForChange(order) || isRejectedVariation) &&
    Boolean(startDate && Date.parse(startDate) <= Date.now())
  )
}

export const canUseServiceRequestTypeFlow = (order: Order): boolean =>
  order.status === 'IN_PROGRESS' || shouldShowServiceRequestTypeQuestions(order)

export const canCreateOrderVersion = (order: Order): boolean => order.canAmend

export const getOrderChangeBlockedMessage = (): string =>
  "You can't make changes to this form because it is being processed by EMS. Try again later."

export const getServiceRequestTypeFlowBlockedMessage = (order: Order): string => {
  if (!order.canAmend) return getOrderChangeBlockedMessage()
  if (order.type === 'REJECTED' && !order.amendmentSourceType) {
    return 'We could not load the history for this form. Try again later.'
  }
  return ORDER_CHANGE_STATUS_CHANGED_MESSAGE
}
