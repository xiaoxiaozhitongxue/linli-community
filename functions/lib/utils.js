export function generateId() {
  return crypto.randomUUID()
}

export function now() {
  return Math.floor(Date.now() / 1000)
}

export function formatDate(timestamp) {
  const date = new Date(timestamp * 1000)
  return date.toISOString()
}

export function formatRelativeTime(timestamp) {
  const now = Math.floor(Date.now() / 1000)
  const diff = now - timestamp

  if (diff < 60) return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
  if (diff < 604800) return `${Math.floor(diff / 86400)}天前`

  return formatDate(timestamp)
}

export function parseJsonBody(request) {
  return request.json()
}

export function getQueryParams(request) {
  const url = new URL(request.url)
  const params = {}
  for (const [key, value] of url.searchParams) {
    params[key] = value
  }
  return params
}

export function validateRequired(data, requiredFields) {
  const missing = []
  for (const field of requiredFields) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      missing.push(field)
    }
  }
  return missing
}

export function validatePhone(phone) {
  return typeof phone === 'string' && /^1[3-9]\d{9}$/.test(phone)
}

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : ''
}

/**
 * 统一的邮箱校验：去除首尾空格、域名不区分大小写；
 * 要求本地部分与域名均合法，拒绝连续点、首尾点与超长输入。
 */
export function validateEmail(email) {
  const normalized = normalizeEmail(email)
  if (!normalized || normalized.length > 254) return false
  const at = normalized.lastIndexOf('@')
  if (at <= 0 || at !== normalized.indexOf('@')) return false
  const local = normalized.slice(0, at)
  const domain = normalized.slice(at + 1)
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) return false
  if (domain.length > 253 || !domain.includes('.')) return false
  const labels = domain.split('.')
  return labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
}

export function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 6 && password.length <= 128
}

/** 仅返回真实手机号；邮箱账号的内部占位值绝不进入公开响应。 */
export function publicPhone(phone) {
  return typeof phone === 'string' && phone !== '' && !phone.startsWith('email:') ? phone : null
}

/** 公开的用户资料；手机号与邮箱只在本人接口返回，不返回密码哈希。 */
export function toPublicUser(user, includeProfile = false) {
  const safe = {
    id: user.id,
    phone: publicPhone(user.phone),
    email: user.email || null,
    nickname: user.nickname,
    avatar: user.avatar || '',
    gender: user.gender || 'other',
    community: user.community,
    role: user.role,
    credit_score: user.credit_score,
    is_verified: user.is_verified === 1,
    created_at: user.created_at
  }
  if (includeProfile) {
    Object.assign(safe, {
      birthday: user.birthday ?? null,
      address: user.address ?? null,
      bio: user.bio ?? null,
      last_active_at: user.last_active_at
    })
  }
  return safe
}
