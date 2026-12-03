import { useCallback, useState } from 'react'
import { apiConfig } from '../api/config'
import { USER_ROLES } from '../api/users'
import useApiData from '../hooks/useApiData'
import DataTable from './DataTable'
import Icon from './Icon'
import { Avatar, StatusBadge } from './UI'
import { DeleteUserDialog, UserDetails } from './UserDialogs'

function sameUser(user, account) {
  return user.id != null && account.id != null && String(user.id).toLowerCase() === String(account.id).toLowerCase()
}

export default function UsersTable({ api, currentUser }) {
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({})
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')
  const pageSize = 10
  const load = useCallback(signal => api.list({ page, pageSize, ...filters, signal }), [api, page, filters])
  const directory = useApiData(load)
  const data = directory.data
  const canDelete = Boolean(currentUser.id != null && apiConfig.deletePath.includes('{id}'))
  const columns = [
    {
      key: 'name', label: 'User',
      render: (row, index) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.name} index={index} />
          <span className="font-semibold text-[#172b46]">{row.name}{sameUser(row, currentUser) && <span className="ml-2 text-xs font-normal text-slate-500">You</span>}</span>
        </div>
      ),
    },
    { key: 'email', label: 'Email', render: row => row.email || '—' },
    { key: 'phone', label: 'Phone', render: row => row.phone || '—' },
    { key: 'roles', label: 'Roles', render: row => row.roles.join(', ') || '—' },
    { key: 'accountType', label: 'Account type', render: row => row.accountType === 'Unknown' ? 'Unclassified' : row.accountType },
    { key: 'status', label: 'Status', render: row => <StatusBadge status={row.status} /> },
    {
      key: 'actions', label: 'Actions',
      render: row => (
        <span className="flex items-center gap-2">
          <button type="button" className="btn-secondary" onClick={() => setDialog({ kind: 'details', row })}>View details</button>
          {canDelete && row.id != null && row.id !== '' && row.isDeleted !== true && !sameUser(row, currentUser) && (
            <button type="button" className="btn-secondary !text-red-700" onClick={() => setDialog({ kind: 'delete', row })}>Delete</button>
          )}
        </span>
      ),
    },
  ]

  async function remove(row) {
    if (sameUser(row, currentUser)) throw new Error('Choose another account to delete.')
    await api.deleteUser(row.id)
    setNotice(`${row.name} was deleted.`)
    directory.reload()
  }

  return (
    <>
      {notice && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-xs text-emerald-800">{notice}</p>}
      <DataTable title="User directory" rows={data?.users} columns={columns} showDetails={false}
        loading={directory.loading} error={directory.error?.message} onRetry={directory.reload}
        pageSize={data?.pageSize ?? pageSize} pagination={{ page, total: data?.total, hasNext: data?.hasNext, onChange: setPage }}
        emptyMessage={Object.values(filters).some(Boolean) ? 'No users match these filters.' : 'No users found.'}
        controls={<form role="search" className="flex flex-wrap gap-2" onSubmit={event => {
          event.preventDefault()
          const { search, role, isDeleted, isBanned } = Object.fromEntries(new FormData(event.currentTarget))
          setFilters({ search: search.trim(), role, isDeleted, isBanned })
          setPage(1)
        }}>
          <input type="search" className="field w-44" name="search" aria-label="Search users" placeholder="Search users" />
          <select className="field" name="role" aria-label="Filter users by role">
            <option value="">All roles</option>
            {USER_ROLES.map(item => <option key={item}>{item}</option>)}
          </select>
          <select className="field" name="isDeleted" aria-label="Filter deleted users">
            <option value="">Any deletion status</option><option value="false">Current accounts</option><option value="true">Deleted accounts</option>
          </select>
          <select className="field" name="isBanned" aria-label="Filter banned users">
            <option value="">Any ban status</option><option value="true">Banned</option><option value="false">Unbanned</option>
          </select>
          <button type="submit" className="btn-secondary"><Icon name="search" size={15} /> Apply filters</button>
        </form>} />
      {dialog?.kind === 'details' && <UserDetails user={dialog.row} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'delete' && <DeleteUserDialog user={dialog.row} onDelete={remove} onClose={() => setDialog(null)} />}
    </>
  )
}
