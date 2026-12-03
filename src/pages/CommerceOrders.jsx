import { useCallback, useMemo, useState } from 'react'
import { createCommerceApi } from '../api/commerce'
import { USER_ROLES } from '../api/users'
import DataTable from '../components/DataTable'
import Icon from '../components/Icon'
import { ServiceDialog, ServiceField, ServiceMutation } from '../components/ServiceControls'
import { PageHeading, StatusBadge } from '../components/UI'
import formatAmount from '../components/formatAmount'
import useApiData from '../hooks/useApiData'

const pageSize = 10
const statuses = {
  Pending: 'Pending', Confirmed: 'Confirmed', Processing: 'Processing', Shipped: 'Shipped', Delivered: 'Delivered',
  CancelledByPartner: 'Cancelled by partner', CancelledByCustomer: 'Cancelled by customer',
}
const progressions = { Pending: 'Confirmed', Confirmed: 'Processing', Processing: 'Shipped', Shipped: 'Delivered' }
const channelLabels = { store: 'Store', marketplace: 'Marketplace', mixed: 'Mixed channels' }
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Africa/Cairo' })
const columns = [
  { key: 'id', label: 'Order', render: row => <span className="font-semibold text-[#172b46]">{row.number ?? row.id ?? '—'}</span> },
  { key: 'customer', label: 'Customer' },
  { key: 'date', label: 'Date', render: row => row.date && Number.isFinite(Date.parse(row.date)) ? dateFormat.format(new Date(row.date)) : '—' },
  { key: 'items', label: 'Items' },
  { key: 'amount', label: 'Total', render: row => formatAmount(row.amount, row.currency === 'EGY' ? 'EGP' : row.currency) },
  { key: 'payment', label: 'Payment method' },
  { key: 'status', label: 'Order status', render: row => row.status ? <StatusBadge status={statuses[row.status] ?? row.status} /> : '—' },
]

function OrderDetails({ api, scope, order, onClose, onSaved }) {
  const [editing, setEditing] = useState(false)
  const status = Object.keys(statuses).find(key => key.toLowerCase() === String(order.status).toLowerCase())
  const next = progressions[status]
  const changes = !next || scope === 'admin' ? [] : scope === 'customer' ? ['CancelledByCustomer'] : [next, 'CancelledByPartner']
  const title = `Order ${order.number ?? order.id}`
  if (editing) {
    return <ServiceMutation title="Update order status" onClose={() => setEditing(false)} onSubmit={async data => {
      const status = data.get('status')
      if (!changes.includes(status)) throw new Error('Choose an available status.')
      await api.changeOrderStatus(order.id, { status, concurrencyStamp: order.concurrencyStamp ?? null })
      onSaved('Order status updated.')
      onClose()
    }}>
      <p className="text-sm text-slate-600">{title}</p>
      <ServiceField label="New status">
        <select className="field" name="status" required defaultValue="">
          <option value="">Choose a status</option>
          {changes.map(value => <option key={value} value={value}>{statuses[value]}</option>)}
        </select>
      </ServiceField>
    </ServiceMutation>
  }
  return (
    <ServiceDialog title={title} onClose={onClose}>
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-slate-700">
        {order.status && <StatusBadge status={statuses[status] ?? order.status} />}
        <span>{channelLabels[order.salesChannel] ?? 'Channel unclassified'}</span>
        <span>{formatAmount(order.amount, order.currency === 'EGY' ? 'EGP' : order.currency)}</span>
      </div>
      {(order.customer || order.partner) && <dl className="mb-4 space-y-2 text-sm">
        {order.customer && <div className="flex gap-3"><dt className="text-slate-500">Customer</dt><dd>{order.customer}</dd></div>}
        {order.partner && <div className="flex gap-3"><dt className="text-slate-500">Partner</dt><dd>{order.partner}</dd></div>}
      </dl>}
      {order.lineItems.length > 0 && <ul className="divide-y divide-slate-100">
        {order.lineItems.map((item, index) => <li key={`${item.id}-${index}`} className="flex justify-between gap-3 py-2 text-sm">
          <span>{item.name ?? item.id ?? 'Product'}{item.salesChannel && <span className="ml-2 text-xs text-slate-500">{channelLabels[item.salesChannel]}</span>}</span>
          <span>{item.quantity ?? '—'}</span>
        </li>)}
      </ul>}
      {order.id != null && changes.length > 0 && <button className="btn-primary mt-4" type="button" onClick={() => setEditing(true)}>Change status</button>}
    </ServiceDialog>
  )
}

export default function CommerceOrders({ request, salesChannel = '', initialScope = 'admin' }) {
  const api = useMemo(() => createCommerceApi(request, salesChannel), [request, salesChannel])
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [scope, setScope] = useState(initialScope)
  const [filters, setFilters] = useState({})
  const [selected, setSelected] = useState(null)
  const [notice, setNotice] = useState('')
  const loadOrders = useCallback(signal => api.getOrders({ page, pageSize, status, scope, ...filters }, { signal }), [api, page, status, scope, filters])
  const orders = useApiData(loadOrders)
  const admin = scope === 'admin'
  const filterLoadedRows = Boolean(salesChannel && !admin)
  const rows = filterLoadedRows ? orders.data?.rows.filter(row => row.salesChannel === salesChannel.toLowerCase()) : orders.data?.rows
  const forbidden = orders.error?.status === 403
  const orderColumns = [
    ...columns,
    ...(admin ? [{ key: 'partner', label: 'Partner' }] : []),
    ...(!salesChannel || admin ? [{ key: 'salesChannel', label: 'Sales channel', render: row => channelLabels[row.salesChannel] ?? 'Unclassified' }] : []),
    { key: 'actions', label: 'Actions', render: row => <button className="btn-secondary" type="button" onClick={() => setSelected(row)}>View details</button> },
  ]
  return (
    <>
      <PageHeading eyebrow={salesChannel ? salesChannel.toUpperCase() : 'COMMERCE'} title={salesChannel ? 'Orders' : 'All orders'}
        description={admin ? 'Review orders across accounts.' : 'Order history and status changes for the signed-in account.'} />
      {notice && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800" role="status">{notice}</p>}
      <DataTable title="Order history" rows={rows} columns={orderColumns} pageSize={orders.data?.pageSize ?? pageSize} showDetails={false}
        loading={orders.loading} error={forbidden ? `This account does not have access to ${scope} orders.` : orders.error?.message}
        onRetry={forbidden ? undefined : orders.reload}
        emptyMessage={salesChannel ? `No ${salesChannel} orders on this page.` : 'No orders found.'}
        description={filterLoadedRows && orders.data?.rows.some(row => !row.salesChannel || row.salesChannel === 'mixed') ? 'See All orders for unclassified and mixed-channel orders.' : undefined}
        pagination={{ page, total: filterLoadedRows ? undefined : orders.data?.total, hasNext: orders.data?.hasNext, onChange: setPage }}
        controls={
          <div className="flex flex-wrap gap-2">
            <select className="field" aria-label="Order scope" value={scope} onChange={event => {
              setScope(event.target.value)
              setPage(1)
              setNotice('')
            }}><option value="admin">Admin orders</option><option value="partner">Partner orders</option><option value="customer">Customer orders</option></select>
            <select className="field" aria-label="Filter orders by status" value={status} onChange={event => {
              setStatus(event.target.value)
              setPage(1)
            }}>
              <option value="">All statuses</option>
              {Object.entries(statuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
            {admin && <form role="search" className="flex flex-wrap gap-2" onSubmit={event => {
              event.preventDefault()
              const values = new FormData(event.currentTarget)
              setFilters({
                search: values.get('search').trim(), role: values.get('role'),
                paymentMethod: values.get('paymentMethod').trim(), salesChannel: values.get('salesChannel') ?? '',
              })
              setPage(1)
            }}>
              <input className="field w-40" name="search" type="search" placeholder="Search orders" aria-label="Search orders" defaultValue={filters.search} />
              {!salesChannel && <select className="field" name="salesChannel" aria-label="Filter orders by sales channel" defaultValue={filters.salesChannel}>
                <option value="">All sales channels</option><option>Marketplace</option><option>Store</option>
              </select>}
              <select className="field" name="role" aria-label="Filter orders by role" defaultValue={filters.role}>
                <option value="">All roles</option>{USER_ROLES.map(role => <option key={role}>{role}</option>)}
              </select>
              <input className="field w-36" name="paymentMethod" list="order-payment-methods" placeholder="Payment method"
                aria-label="Filter orders by payment method" defaultValue={filters.paymentMethod} />
              <datalist id="order-payment-methods"><option value="CashOnDelivery" /></datalist>
              <button type="submit" className="btn-secondary"><Icon name="search" size={15} /> Apply filters</button>
            </form>}
            {salesChannel && <a className="btn-secondary" href={`#/orders?scope=${scope}`}>All orders</a>}
          </div>
        }
      />
      {selected && <OrderDetails api={api} scope={scope} order={selected} onClose={() => setSelected(null)}
        onSaved={message => { setNotice(message); orders.reload() }} />}
    </>
  )
}
