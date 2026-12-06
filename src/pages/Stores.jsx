import { useCallback, useMemo, useState } from 'react'
import { categoryRows, createCommerceApi } from '../api/commerce'
import DataTable from '../components/DataTable'
import { ServiceDialog, ServiceResourceError } from '../components/ServiceControls'
import { PageHeading, TableThumbnail } from '../components/UI'
import useApiData from '../hooks/useApiData'

function StoreDialog({ api, id, categories, onClose }) {
  const load = useCallback(signal => api.getStore(id, { signal }), [api, id])
  const resource = useApiData(load)
  const store = resource.data
  if (resource.loading || resource.error) {
    return <ServiceDialog title={id === 'me' ? 'My store' : 'Store information'} onClose={onClose}><ServiceResourceError resource={resource} /></ServiceDialog>
  }
  if (!store) return <ServiceDialog title={id === 'me' ? 'My store' : 'Store information'} onClose={onClose}>
    <p className="text-sm text-slate-600">No store found.</p>
  </ServiceDialog>
  return (
    <ServiceDialog title={id === 'me' ? 'My store' : (store.name || 'Store information')} onClose={onClose}>
      <div className="mb-4 flex items-center gap-3"><TableThumbnail image={store.image} /><p className="font-semibold text-[#172b46]">{store.name ?? store.id}</p></div>
      <p className="text-sm text-slate-600">
        Categories {store.categoryNames.length ? store.categoryNames.join(', ') : store.categoryIds.map(id => categories.find(row => row.id === String(id))?.name ?? id).join(', ') || '—'}
      </p>
    </ServiceDialog>
  )
}

export default function Stores({ request }) {
  const api = useMemo(() => createCommerceApi(request, 'Store'), [request])
  const [selected, setSelected] = useState(null)
  const loadStores = useCallback(signal => api.getStores({ signal }), [api])
  const loadCategories = useCallback(async signal => categoryRows(await api.getCategories({ signal })), [api])
  const stores = useApiData(loadStores)
  const categories = useApiData(loadCategories)
  const columns = [
    { key: 'name', label: 'Store', render: row => <div className="flex items-center gap-3"><TableThumbnail image={row.image} /><strong>{row.name ?? row.id}</strong></div> },
    { key: 'categories', label: 'Categories', render: row => row.categoryNames.join(', ') || row.categoryIds.map(id => categories.data?.find(item => item.id === String(id))?.name ?? id).join(', ') || '—' },
    { key: 'actions', label: 'Actions', render: row => row.id != null && <button type="button" className="btn-secondary" onClick={() => setSelected(row.id)}>View details</button> },
  ]
  return (
    <>
      <PageHeading eyebrow="STORE" title="Stores">
        <button type="button" className="btn-secondary" onClick={() => setSelected('me')}>My store</button>
      </PageHeading>
      {categories.error && <div className="mb-4"><ServiceResourceError resource={categories} /></div>}
      <DataTable title="Store directory" rows={stores.data} columns={columns} showDetails={false}
        loading={stores.loading} error={stores.error?.message} onRetry={stores.reload} emptyMessage="No stores found." />
      {selected != null && <StoreDialog api={api} id={selected} categories={categories.data ?? []} onClose={() => setSelected(null)} />}
    </>
  )
}
