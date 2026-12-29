import {
  createResponse,
  createErrorResponse,
  getDb,
  now,
  validateRequired,
  validateEmail,
  normalizeEmail,
  toPublicUser,
  createToken
} from '../../lib/index.js'
import { verifyPassword } from '../../lib/auth.js'

export async function onRequestPost(context) {
  try {
    const { request } = context
    const body = await request.json()
    const { email, password } = body || {}
    const emailValue = typeof email === 'string' ? email.trim() : ''
    const passwordValue = typeof password === 'string' ? password : ''

    // 验证必填参数
    const missingFields = validateRequired({ email: emailValue, password: passwordValue }, ['email', 'password'])
    if (missingFields.length > 0) {
      return createErrorResponse(400, '请输入邮箱和密码')
    }

    // 登录仅支持邮箱 + 密码；手机号不再作为登录方式。
    const identity = normalizeEmail(emailValue)
    if (!validateEmail(identity)) {
      return createErrorResponse(400, '请输入正确的邮箱地址')
    }

    const db = getDb(context)

    // 查找用户
    const user = await db.get('SELECT * FROM users WHERE lower(email) = ?', [identity])
    const invalidMessage = '账号或密码错误'
    if (!user) return createErrorResponse(401, invalidMessage)

    // 验证密码
    if (passwordValue.length > 128) return createErrorResponse(401, invalidMessage)
    const isValid = await verifyPassword(passwordValue, user.password)
    if (!isValid) {
      return createErrorResponse(401, invalidMessage)
    }

    // 更新最后活跃时间
    await db.update('users', {
      last_active_at: now()
    }, 'id = ?', [user.id])

    // 生成 token
    const token = await createToken({ userId: user.id }, context)

    const safeUser = toPublicUser(user, true)

    return createResponse({
      token,
      user: safeUser
    }, '登录成功')
  } catch (error) {
    console.error('Login error:', error)
    return createErrorResponse(500, '登录失败，请稍后重试')
  }
}

export function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  })
}
