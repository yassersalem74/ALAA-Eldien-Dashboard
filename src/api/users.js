import { ApiError } from './client.js'
import { field, queryPath, readPage } from './pagination.js'

const companiesPath = '/api/v1/admin/companies'
export const USER_ROLES = ['SuperAdmin', 'Admin', 'Provider', 'Company', 'CompanyCandidate', 'AlaaEldin']
export const COMPANY_STATUSES = ['Pending', 'Approved', 'Rejected']

function normalizeCompany(company) {
  if (!company || typeof company !== 'object' || Array.isArray(company)) throw new ApiError('The backend returned an invalid company record.')
  const contact = field(company, 'user')
  const rawStatus = field(company, 'companyStatus') ?? field(company, 'status')
  const status = typeof rawStatus === 'string' ? rawStatus.trim() : ''
  return {
    id: field(company, 'companyId') ?? field(company, 'id'),
    name: field(company, 'companyName') || field(company, 'name') || 'Unnamed company',
    email: field(company, 'email') ?? field(company, 'companyEmail') ?? field(contact, 'email'),
    phone: field(company, 'phoneNumber') ?? field(company, 'phone') ?? field(contact, 'phoneNumber'),
    submitted: field(company, 'createdAt') ?? field(company, 'createdOn'),
    status: COMPANY_STATUSES.find(value => value.toLowerCase() === status.toLowerCase()) ?? (status || 'Not provided'),
    adminNote: field(company, 'adminNote') ?? '',
    concurrencyStamp: field(company, 'concurrencyStamp'),
  }
}

export function normalizeUser(user) {
  if (!user || typeof user !== 'object' || Array.isArray(user)) throw new ApiError('The backend returned an invalid user record.')
  const type = field(user, 'accountType') ?? field(user, 'userType')
  const accountType = typeof type === 'string' ? ({ individual: 'Individual', company: 'Company' })[type.trim().toLowerCase()] : undefined
  const isCompany = field(user, 'isCompany')
  const isActive = field(user, 'isActive')
  const isDeleted = field(user, 'isDeleted')
  const isBanned = field(user, 'isBanned')
  const rawRoles = field(user, 'roles') ?? field(user, 'role') ?? []
  const roles = (Array.isArray(rawRoles) ? rawRoles : [rawRoles])
    .map(role => typeof role === 'string' ? role : field(role, 'name') ?? field(role, 'roleName'))
    .filter(role => typeof role === 'string' && role.trim())
  const email = field(user, 'email') || ''
  return {
    id: field(user, 'id') ?? field(user, 'userId') ?? null,
    name: field(user, 'fullName') || field(user, 'name') || [field(user, 'firstName'), field(user, 'lastName')].filter(Boolean).join(' ') || field(user, 'userName') || email,
    email, phone: field(user, 'phoneNumber') || field(user, 'phone') || '',
    accountType: accountType || (typeof isCompany === 'boolean' ? (isCompany ? 'Company' : 'Individual') : 'Unknown'),
    roles, companyName: field(user, 'companyName') || '', city: field(user, 'city') || '',
    joined: field(user, 'createdAt') || field(user, 'joined') || '',
    isDeleted, isBanned,
    status: isDeleted === true ? 'Deleted' : isBanned === true ? 'Banned' : field(user, 'status') ||
      (typeof isActive === 'boolean' ? (isActive ? 'Active' : 'Inactive') : 'Not provided'),
  }
}

export function createUsersApi(request, { listPath = '/api/v1/admin/users', deletePath = '' } = {}) {
  return {
    async getMe(options) {
      return normalizeUser(await request('/api/v1/users/me', options))
    },
    changePassword: body => request('/api/v1/users/me/change-password', { method: 'POST', body }),
    async list({ page = 1, pageSize = 10, search, role, isDeleted, isBanned, ...options } = {}) {
      if (!listPath) throw new ApiError('The admin endpoint for listing users has not been provided.')
      if (/\/me\/?(?:\?|$)/i.test(listPath)) throw new ApiError('The current-account endpoint cannot be used as the user directory.')
      const data = await request(queryPath(listPath, { page, pageSize, search, role, isDeleted, isBanned }), options)
      const { rows, ...pagination } = readPage(data, 'users', page, pageSize)
      return { ...pagination, users: rows.map(normalizeUser) }
    },
    async listCompanies({ page, pageSize, search, status }, options) {
      const data = await request(queryPath(companiesPath, { pageNumber: page, pageSize, search, status }), options)
      const result = readPage(data, 'companies', page, pageSize)
      return { ...result, rows: result.rows.map(normalizeCompany) }
    },
    async reviewCompany(id, { isApproved, adminNote, concurrencyStamp }) {
      if (id == null || String(id).trim() === '') throw new ApiError('A company ID is required.')
      if (typeof isApproved !== 'boolean') throw new ApiError('Choose Accept or Refuse.')
      return request(`${companiesPath}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: { isApproved, adminNote: adminNote?.trim() || null, concurrencyStamp: concurrencyStamp ?? null },
      })
    },
    async deleteUser(id, options) {
      if (!deletePath || !deletePath.includes('{id}')) throw new ApiError('An admin delete endpoint containing {id} is required.')
      if (id === null || id === undefined || String(id).trim() === '' || String(id).toLowerCase() === 'me') throw new ApiError('A valid user ID is required.')
      const path = deletePath.replaceAll('{id}', encodeURIComponent(String(id)))
      if (/\/me(?:\/|\?|$)/i.test(path)) throw new ApiError('Deleting another user must never use the current-account endpoint.')
      return request(path, { ...options, method: 'DELETE' })
    },
  }
}
