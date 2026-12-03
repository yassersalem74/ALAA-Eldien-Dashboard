import { useCallback, useEffect, useState } from 'react'
import { adminTokenKey, clearSavedAdminToken, getSavedAdminToken, restoreAdminSession, saveAdminToken, sessionExpiredMessage, signInAdmin } from './api/adminSession'
import { apiConfig } from './api/config'
import AdminLogin from './pages/AdminLogin'
import Icon from './components/Icon'
import CommerceCategories from './pages/CommerceCategories'
import CommerceOrders from './pages/CommerceOrders'
import CommerceProducts from './pages/CommerceProducts'
import Users from './pages/Users'
import Services from './pages/Services'
import ServiceNames from './pages/ServiceNames'
import ServiceAppointments from './pages/ServiceAppointments'
import Home from './pages/Home'
import Locations from './pages/Locations'
import Stores from './pages/Stores'
import Account from './pages/Account'

const serviceRoutes = {
  services: Services, 'service-names': ServiceNames, packages: Services,
  appointments: ServiceAppointments, subscriptions: ServiceAppointments, occurrences: ServiceAppointments,
}

const navigation = [
  { section: 'Overview', items: [{ path: 'home', label: 'Home', icon: 'home' }] },
  { section: 'Management', items: [
    { path: 'users', label: 'Users', icon: 'users' },
    { path: 'account', label: 'My account', icon: 'shield' },
    { key: 'locations', label: 'Locations', icon: 'location', children: [
      { path: 'governorates', label: 'Governorates' },
      { path: 'neighborhoods', label: 'Neighborhoods' },
    ] },
    { key: 'service', label: 'Service', icon: 'services', children: [
      { path: 'services', label: 'Services' },
      { path: 'service-names', label: 'Service names' },
      { path: 'packages', label: 'Packages' },
      { path: 'appointments', label: 'Appointments' },
      { path: 'subscriptions', label: 'Subscriptions' },
      { path: 'occurrences', label: 'Occurrences' },
    ] },
  ] },
  { section: 'Commerce', items: [
    { path: 'orders', label: 'All orders', icon: 'orders' },
    { key: 'marketplace', label: 'Marketplace', icon: 'marketplace', children: [
      { path: 'marketplace/categories', label: 'Categories' },
      { path: 'marketplace/sub-categories', label: 'Sub categories' },
      { path: 'marketplace/products', label: 'Products' },
      { path: 'marketplace/orders', label: 'Orders' },
    ] },
    { key: 'store', label: 'Store', icon: 'store', children: [
      { path: 'store/directory', label: 'Stores' },
      { path: 'store/categories', label: 'Categories' },
      { path: 'store/sub-categories', label: 'Sub categories' },
      { path: 'store/products', label: 'Products' },
      { path: 'store/orders', label: 'Orders' },
    ] },
  ] },
]

const pages = navigation.flatMap(group => group.items.flatMap(item => item.children || [item]))
const currentPath = () => window.location.hash.slice(2) || 'home'
const isActivePath = (path, target) => path === target || path.startsWith(`${target}/`)

function decodePathId(id) {
  try { return id ? decodeURIComponent(id) : undefined } catch { return id }
}

function NavigationItem({ item, path, expanded, onToggle }) {
  if (!item.children) {
    const active = path === item.path
    return <a href={`#/${item.path}`} aria-current={active ? 'page' : undefined} className={`group mb-1 flex items-center gap-3 rounded-lg px-3 py-3 text-[12px] font-medium transition-colors ${active ? 'bg-[#2a3b51] text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
      <Icon name={item.icon} size={19} className={active ? 'text-[#efc567]' : 'text-slate-500 group-hover:text-slate-300'} />{item.label}
      {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#efc567]" />}
    </a>
  }
  const childActive = item.children.some(child => isActivePath(path, child.path))
  const open = expanded[item.key] || childActive
  return <div className="mb-1">
    <button type="button" onClick={() => onToggle(item.key, open)} aria-expanded={open} className={`group flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[12px] font-medium transition-colors ${childActive ? 'text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
      <Icon name={item.icon} size={19} className={childActive ? 'text-[#efc567]' : 'text-slate-500 group-hover:text-slate-300'} />{item.label}
      <Icon name="chevronDown" size={14} className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <div className="ml-[21px] border-l border-white/10 pb-1 pl-4">
      {item.children.map(child => { const active = isActivePath(path, child.path); return <a key={child.path} href={`#/${child.path}`} aria-current={active ? 'page' : undefined} className={`mb-0.5 flex items-center rounded-md px-3 py-2.5 text-[11px] transition-colors ${active ? 'bg-white/[0.08] font-medium text-white' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'}`}>{child.label}{active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#efc567]" />}</a> })}
    </div>}
  </div>
}

function Dashboard({ session, onSignOut }) {
  const [fragment, setFragment] = useState(currentPath)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [expanded, setExpanded] = useState({})
  useEffect(() => { const navigate = () => { setFragment(currentPath()); setMobileOpen(false) }; window.addEventListener('hashchange', navigate); return () => window.removeEventListener('hashchange', navigate) }, [])
  const [path, query] = fragment.split('?', 2)
  const options = new URLSearchParams(query)
  const scope = options.get('scope')
  const initialScope = scope === 'customer' || scope === 'partner' ? scope : 'admin'
  const commerceRoute = /^(marketplace|store)\/(?:(categories|sub-categories)(?:\/([^/]+)(?:\/([^/]+)\/form)?)?|(products|orders))$/.exec(path)
  const [, channelPath, taxonomy, categoryId, subcategoryId, listing] = commerceRoute ?? []
  const salesChannel = channelPath === 'store' ? 'Store' : 'Marketplace'
  const page = pages.find(item => item.path === (taxonomy ? `${channelPath}/${taxonomy}` : path))
  const CommerceListing = listing === 'products' ? CommerceProducts : CommerceOrders
  const ServicePage = Object.hasOwn(serviceRoutes, path) ? serviceRoutes[path] : null

  return <div className="min-h-screen bg-[#f6f7f9] text-slate-800">
    {mobileOpen && <button className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#101e35] px-5 transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <a href="#/home" className="flex h-[110px] shrink-0 items-center gap-3 border-b border-white/10 px-2" aria-label="Alaa Eldien home">
        <div className="flex h-[65px] w-[53px] items-center justify-center overflow-hidden rounded-xl bg-white"><img src="/alaa-logo.png" alt="Alaa Eldien logo" className="h-[60px] w-auto object-contain" /></div>
        <div><p className="text-[18px] font-bold tracking-tight text-white">Alaa Eldien<span className="text-[#e9b94d]">.</span></p><p className="mt-1 text-[10px] font-medium tracking-[0.21em] text-slate-400">ADMIN DASHBOARD</p></div>
      </a>
      <nav className="flex-1 overflow-y-auto py-7" aria-label="Main navigation">
        {navigation.map(group => <div key={group.section} className="mb-7 last:mb-0"><p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.17em] text-slate-500">{group.section}</p>{group.items.map(item => <NavigationItem key={item.path || item.key} item={item} path={path} expanded={expanded} onToggle={(key, open) => setExpanded(value => ({ ...value, [key]: !open }))} />)}</div>)}
      </nav>
      <div className="border-t border-white/10 px-2 py-5"><p className="text-xs font-semibold text-white">Admin workspace</p><p className="mt-1 text-[10px] text-slate-500">Alaa Eldien</p></div>
    </aside>
    <div className="lg:pl-[260px]">
      <header className="flex min-h-[78px] items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-5 sm:px-8 xl:px-10">
        <div className="flex items-center gap-3"><button className="icon-button lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Icon name="menu" /></button><span className="hidden text-xs text-slate-400 sm:inline">Workspace</span><Icon name="chevronRight" size={13} className="hidden text-slate-300 sm:block" /><span className="text-xs font-semibold text-slate-700">{page?.label || 'Page not found'}</span></div>
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden max-w-48 truncate text-xs font-medium text-slate-600 sm:block" title={session.account.email || session.account.name}>
            {session.account.name}
          </span>
          <button className="btn-secondary shrink-0" type="button" onClick={onSignOut}>
            <Icon name="logout" size={15} /> Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-[1600px] px-5 py-7 sm:px-8 sm:py-8 xl:px-10">
        {taxonomy ? (
          <CommerceCategories key={path} request={session.request} salesChannel={salesChannel}
            view={taxonomy} categoryId={decodePathId(categoryId)} subcategoryId={decodePathId(subcategoryId)} />
        ) : listing ? <CommerceListing key={fragment} request={session.request} salesChannel={salesChannel} account={session.account} initialScope={initialScope} />
          : path === 'home' ? <Home session={session} />
          : path === 'users' ? <Users key={fragment} session={session} companyStatus={options.get('status')} />
          : path === 'account' ? <Account session={session} />
          : path === 'orders' ? <CommerceOrders key={fragment} request={session.request} initialScope={initialScope} />
          : path === 'store/directory' ? <Stores request={session.request} />
          : path === 'governorates' || path === 'neighborhoods' ? <Locations key={path} kind={path} request={session.request} />
          : ServicePage ? <ServicePage key={fragment} kind={path} request={session.request} initialScope={initialScope} />
          : <div className="panel p-12 text-center"><h1 className="text-xl font-semibold">Page not found</h1><a href="#/home" className="btn-primary mt-5 inline-flex">Go to Home</a></div>}
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-5 text-[10px] text-slate-400"><p>© 2026 Alaa Eldien. All rights reserved.</p><p>Admin dashboard</p></footer>
      </main>
    </div>
  </div>
}

const signedOut = { session: null, pendingToken: null, notice: '', restoreError: '', renew: false }

export default function App() {
  const [{ session, pendingToken, notice, restoreError, renew }, setAccess] = useState(() => ({
    ...signedOut, pendingToken: getSavedAdminToken(),
  }))

  const expireSession = useCallback(token => {
    if (apiConfig.credentials === 'include' && getSavedAdminToken() === token) {
      setAccess(current => current.session?.token === token ? { ...signedOut, pendingToken: token, renew: true } : current)
      return
    }
    clearSavedAdminToken(token)
    setAccess(current => current.session?.token === token || current.pendingToken === token
      ? { ...signedOut, notice: sessionExpiredMessage }
      : current)
  }, [])

  useEffect(() => {
    if (!pendingToken || restoreError) return
    const controller = new AbortController()
    restoreAdminSession(pendingToken, expireSession, { signal: controller.signal, renew }).then(restored => {
      if (controller.signal.aborted) return
      if (restored.token !== pendingToken && getSavedAdminToken() !== restored.token) return
      setAccess(current => current.pendingToken === pendingToken ? { ...signedOut, session: restored } : current)
    }, error => {
      if (controller.signal.aborted) return
      const rejected = error.status === 401 || error.status === 403
      if (rejected) clearSavedAdminToken(pendingToken)
      setAccess(current => {
        if (current.pendingToken !== pendingToken) return current
        return rejected ? { ...signedOut, notice: error.message } : { ...current, restoreError: error.message }
      })
    })
    return () => controller.abort()
  }, [pendingToken, restoreError, expireSession, renew])

  useEffect(() => {
    function syncSession(event) {
      if (event.key !== adminTokenKey && event.key !== null) return
      const savedToken = getSavedAdminToken()
      setAccess(current => (current.session?.token ?? current.pendingToken) === savedToken
        ? current
        : { ...signedOut, pendingToken: savedToken })
    }
    window.addEventListener('storage', syncSession)
    return () => window.removeEventListener('storage', syncSession)
  }, [])

  useEffect(() => {
    if (session?.expiresAt == null) return
    let timer
    function scheduleExpiry() {
      const remaining = session.expiresAt - Date.now()
      if (remaining <= 0) expireSession(session.token)
      else timer = window.setTimeout(scheduleExpiry, Math.min(remaining, 2147483647))
    }
    timer = window.setTimeout(scheduleExpiry, Math.min(Math.max(session.expiresAt - Date.now(), 0), 2147483647))
    return () => window.clearTimeout(timer)
  }, [session, expireSession])

  async function handleSignIn(email, password) {
    const signedIn = await signInAdmin(email, password, expireSession)
    saveAdminToken(signedIn.token)
    setAccess({ ...signedOut, session: signedIn })
  }

  if (pendingToken && !restoreError) {
    return <main className="grid min-h-dvh place-items-center bg-[#f6f7f9] px-4 text-slate-600">
      <p role="status" className="text-sm">Restoring your session…</p>
    </main>
  }

  if (!session) return <AdminLogin notice={restoreError || notice} onSignIn={handleSignIn}
    onRetry={restoreError ? () => setAccess(current => ({ ...current, restoreError: '' })) : undefined} />

  return <Dashboard session={session} onSignOut={() => {
    clearSavedAdminToken(session.token)
    setAccess(signedOut)
  }} />
}
