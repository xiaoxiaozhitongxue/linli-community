/** 登录标识与账号级存储作用域。前后端校验规则保持一致。 */
export type AccountKind = 'email'

export function normalizeEmail(email: unknown): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : ''
}

export function isValidPhone(value: unknown): boolean {
  return typeof value === 'string' && /^1[3-9]\d{9}$/.test(value)
}

export function isValidEmail(value: unknown): boolean {
  const email = normalizeEmail(value)
  if (!email || email.length > 254) return false
  const at = email.lastIndexOf('@')
  if (at <= 0 || at !== email.indexOf('@')) return false
  const local = email.slice(0, at)
  const domain = email.slice(at + 1)
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) return false
  if (domain.length > 253 || !domain.includes('.')) return false
  return domain.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
}

/** 当前仅支持邮箱登录；保留该函数作为账号类型边界。 */
export function getAccountKind(account: unknown): AccountKind {
  return 'email'
}

export function isValidAccount(account: unknown): boolean {
  return isValidEmail(account)
}

/** 返回去空格并规范化大小写后的登录标识。 */
export function normalizeAccount(account: unknown): string {
  return normalizeEmail(account)
}

export interface AccountIdentity {
  id?: string | null
  phone?: string | null
  email?: string | null
}

/**
 * 本地内容的账号隔离键：账号统一使用规范化邮箱；
 * 无邮箱的历史本地账号才回退到旧手机号或用户 ID，不退化成全局存储。
 */
export function getAccountScope(user: AccountIdentity | null | undefined): string {
  if (!user) return ''
  return normalizeEmail(user.email) || user.phone || user.id || ''
}
