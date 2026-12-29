import {
  createResponse,
  createErrorResponse,
  getDb,
  generateId,
  now,
  validateRequired,
  validateEmail,
  normalizeEmail,
  isValidPassword,
  toPublicUser,
  createToken
} from '../../lib/index.js'
import { hashPassword } from '../../lib/auth.js'

export async function onRequestPost(context) {
  try {
    const { request } = context
    const body = await request.json()
    const { phone, email, password, confirmPassword, nickname, community, avatar, gender } = body || {}
    if (typeof phone === 'string' && phone.trim() !== '') {
      return createErrorResponse(400, '仅支持邮箱注册')
    }
    const missingFields = validateRequired(body, ['email', 'password', 'confirmPassword', 'nickname'])
    if (missingFields.length > 0) {
      return createErrorResponse(400, '缺少必要参数', { missing: missingFields })
    }
    if (typeof email !== 'string' || typeof password !== 'string' || typeof confirmPassword !== 'string') {
      return createErrorResponse(400, '邮箱或密码格式不正确')
    }
    if (typeof nickname !== 'string') {
      return createErrorResponse(400, '昵称格式不正确')
    }
    if (community !== undefined && typeof community !== 'string') {
      return createErrorResponse(400, '社区格式不正确')
    }
    const communityName = typeof community === 'string' && community.trim() ? community.trim() : '未选择社区'
    if (communityName.length > 30) {
      return createErrorResponse(400, '社区名称不能超过30个字符')
    }

    const identity = normalizeEmail(email)
    if (!validateEmail(identity)) {
      return createErrorResponse(400, '邮箱格式不正确')
    }

    // 密码长度与二次确认；确认密码不落库。
    if (!isValidPassword(password)) {
      return createErrorResponse(400, '密码长度需为6-128位')
    }
    if (password !== confirmPassword) {
      return createErrorResponse(400, '两次输入的密码不一致')
    }
    if (nickname.trim().length < 2 || nickname.trim().length > 30) {
      return createErrorResponse(400, '昵称长度需为2-30个字符')
    }

    const db = getDb(context)

    // 检查邮箱是否已注册（邮箱统一小写存储）
    const existingUser = await db.get('SELECT id FROM users WHERE lower(email) = ?', [identity])
    if (existingUser) {
      return createErrorResponse(400, '该邮箱已注册')
    }

    // 创建用户
    const userId = generateId()
    const hashedPassword = await hashPassword(password)
    const nowTimestamp = now()

    const newUser = {
      id: userId,
      email: identity,
      // 兼容历史 users.phone NOT NULL 约束；内部占位值由 publicPhone() 在出口脱敏。
      phone: `email:${userId}`,
      password: hashedPassword,
      nickname: nickname.trim(),
      community: communityName,
      avatar: avatar || '',
      gender: ['male', 'female', 'other'].includes(gender) ? gender : 'other',
      role: 'resident',
      credit_score: 100,
      is_verified: 0,
      created_at: nowTimestamp,
      updated_at: nowTimestamp,
      last_active_at: nowTimestamp
    }
    try {
      await db.insert('users', newUser)
    } catch (error) {
      // 唯一索引兜底并发注册，避免把数据库内部错误暴露给客户端
      if (String(error?.message).includes('UNIQUE')) {
        return createErrorResponse(400, '该邮箱已注册')
      }
      throw error
    }

    // 获取创建的用户信息
    const user = await db.get('SELECT * FROM users WHERE id = ?', [userId])

    // 生成 token
    const token = await createToken({ userId: user.id }, context)

    const safeUser = toPublicUser(user)

    return createResponse({
      token,
      user: safeUser
    }, '注册成功')
  } catch (error) {
    console.error('Register error:', error)
    return createErrorResponse(500, '注册失败，请稍后重试')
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
