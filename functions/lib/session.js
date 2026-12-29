import { generateId, now } from './utils.js'

const TOKEN_EXPIRE = 7 * 24 * 60 * 60

// 未配置 JWT_SECRET 时生成进程级随机密钥，避免硬编码密钥可被任意伪造 Token。
// 生产环境请在 Cloudflare Pages 环境变量中配置 JWT_SECRET。
let runtimeSecret = ''

function getJwtSecret(context) {
  if (context && context.env && context.env.JWT_SECRET) {
    return context.env.JWT_SECRET
  }
  // Workers 禁止在模块全局作用域生成随机数，延迟到请求处理时创建。
  if (!runtimeSecret) {
    runtimeSecret = Array.from(crypto.getRandomValues(new Uint8Array(32)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
  }
  return runtimeSecret
}

function base64UrlEncode(str) {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

function base64UrlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/')
  while (str.length % 4) {
    str += '='
  }
  const binary = atob(str)
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

async function hmacSha256(data, secret) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data))
  return base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)))
}

export async function createToken(payload, context) {
  const header = { alg: 'HS256', typ: 'JWT' }
  const nowTimestamp = now()
  const tokenPayload = {
    ...payload,
    iat: nowTimestamp,
    exp: nowTimestamp + TOKEN_EXPIRE
  }

  const headerB64 = base64UrlEncode(JSON.stringify(header))
  const payloadB64 = base64UrlEncode(JSON.stringify(tokenPayload))
  const signature = await hmacSha256(`${headerB64}.${payloadB64}`, getJwtSecret(context))

  return `${headerB64}.${payloadB64}.${signature}`
}

export async function verifyToken(token, context) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) {
      return null
    }

    const [headerB64, payloadB64, signature] = parts
    const header = JSON.parse(base64UrlDecode(headerB64))
    if (!header || header.alg !== 'HS256') {
      return null
    }
    const expectedSignature = await hmacSha256(`${headerB64}.${payloadB64}`, getJwtSecret(context))

    if (signature !== expectedSignature) {
      return null
    }

    const payload = JSON.parse(base64UrlDecode(payloadB64))

    if (payload.exp && payload.exp < now()) {
      return null
    }

    return payload
  } catch (error) {
    console.error('Token verification error:', error)
    return null
  }
}

export function getTokenFromRequest(request) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader) {
    return null
  }

  const [type, token] = authHeader.split(' ')
  if (type !== 'Bearer' || !token) {
    return null
  }

  return token
}

export async function createSession(userId) {
  const sessionId = generateId()
  return sessionId
}
