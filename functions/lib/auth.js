import { createErrorResponse } from './response.js'
import { getTokenFromRequest, verifyToken } from './session.js'
import { getDb } from './db.js'

// 新用户使用 PBKDF2-SHA256 + 每用户随机盐；兼容历史 SHA-256(password + 固定盐) 数据。
const LEGACY_SALT = 'linli-salt-2024'
const PBKDF2_ITERATIONS = 100000

function toHex(bytes) {
  return Array.from(new Uint8Array(bytes))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false
  }
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

async function legacyHash(password) {
  const encoder = new TextEncoder()
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(password + LEGACY_SALT)))
}

export async function hashPassword(password) {
  const encoder = new TextEncoder()
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
    key,
    256
  )
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(bits)}`
}

export async function verifyPassword(password, hashedPassword) {
  if (!hashedPassword || typeof hashedPassword !== 'string') {
    return false
  }
  if (hashedPassword.startsWith('pbkdf2$')) {
    const parts = hashedPassword.split('$')
    if (parts.length !== 4) {
      return false
    }
    const [, iterationText, saltHex, expected] = parts
    const iterations = Number(iterationText)
    if (!Number.isInteger(iterations) || iterations < 10000 || !/^[0-9a-f]{32}$/.test(saltHex)) {
      return false
    }
    const salt = new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16)))
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    )
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
      key,
      256
    )
    return timingSafeEqualHex(toHex(bits), expected)
  }
  return timingSafeEqualHex(await legacyHash(password), hashedPassword)
}

export async function requireAuth(context) {
  try {
    const { request } = context
    const token = getTokenFromRequest(request)

    if (!token) {
      return createErrorResponse(401, '未授权', '请先登录')
    }

    const payload = await verifyToken(token, context)
    if (!payload || !payload.userId) {
      return createErrorResponse(401, '未授权', '无效的登录凭证')
    }

    const db = getDb(context)
    const user = await db.get('SELECT * FROM users WHERE id = ?', [payload.userId])

    if (!user) {
      return createErrorResponse(401, '未授权', '用户不存在')
    }

    context.user = user
    return null
  } catch (error) {
    console.error('Auth middleware error:', error)
    return createErrorResponse(500, '认证失败', error.message)
  }
}

/** 管理员鉴权：必须已登录且通过认证（is_verified=1） */
export async function requireAdmin(context) {
  const authError = await requireAuth(context)
  if (authError) {
    return authError
  }
  if (context.user.is_verified !== 1 && context.user.is_verified !== true) {
    return createErrorResponse(403, '无管理员权限：该用户未通过认证')
  }
  return null
}
