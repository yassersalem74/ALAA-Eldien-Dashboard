import { useCallback, useState } from 'react'
import useApiData from '../hooks/useApiData'
import formatAmount from './formatAmount'
import { ServiceDialog, ServiceResourceError } from './ServiceControls'
import { TableThumbnail } from './UI'

function displayAttribute(value) {
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object' && value != null) return JSON.stringify(value)
  return String(value ?? '')
}

function ProductRatings({ api, productId, onClose }) {
  const load = useCallback(signal => api.getRatings(productId, { signal }), [api, productId])
  const ratings = useApiData(load)
  return (
    <ServiceDialog title="Product ratings" onClose={onClose}>
      <ServiceResourceError resource={ratings} />
      {ratings.data?.length === 0 && <p className="text-sm text-slate-600">No ratings yet.</p>}
      <ul className="divide-y divide-slate-100">
        {ratings.data?.map((row, index) => (
          <li key={row.id ?? index} className="py-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="font-semibold">{row.user}</span>{row.rating != null && <span>{row.rating} / 5</span>}
            </div>
            {row.feedback && <p className="mt-1 break-words text-slate-600">{row.feedback}</p>}
          </li>
        ))}
      </ul>
    </ServiceDialog>
  )
}

export default function CommerceProductDetails({ api, row, onClose }) {
  const [showRatings, setShowRatings] = useState(false)
  const load = useCallback(signal => api.getProduct(row.id, { signal }), [api, row.id])
  const resource = useApiData(load)
  if (resource.loading || resource.error) {
    return <ServiceDialog title="Product details" onClose={onClose}><ServiceResourceError resource={resource} /></ServiceDialog>
  }
  if (!resource.data) return null
  const product = { ...row, ...Object.fromEntries(Object.entries(resource.data).filter(([, value]) => value != null)) }
  if (showRatings) return <ProductRatings key={product.id} api={api} productId={product.id} onClose={() => setShowRatings(false)} />
  const images = [...new Set([product.image, ...product.images].filter(Boolean))]
  const items = [
    ['Category', product.category], ['Subcategory', product.subcategory],
    ['Price', formatAmount(product.price, product.currency === 'EGY' ? 'EGP' : product.currency)],
    ['Stock', product.quantity], ['Description', product.description],
    ...Object.entries(product.values).map(([key, value]) => [key, displayAttribute(value)]),
  ]
  return (
    <ServiceDialog title={product.name || 'Product details'} onClose={onClose}>
      {images.length > 0 && <div className="mb-3 flex flex-wrap gap-2">
        {images.map(image => <TableThumbnail key={image} image={image} />)}
      </div>}
      <dl className="divide-y divide-slate-100 text-sm">
        {items.filter(([, value]) => value != null && value !== '').map(([key, value], index) => (
          <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 py-2" key={`${key}-${index}`}>
            <dt className="text-slate-500">{key}</dt><dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="btn-secondary mt-5" onClick={() => setShowRatings(true)}>View ratings</button>
    </ServiceDialog>
  )
}
