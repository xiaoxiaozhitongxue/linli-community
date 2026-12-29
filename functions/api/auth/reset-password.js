import {
  createResponse,
  createErrorResponse,
  getDb,
  now,
  validateRequired,
  validatePhone
} from '../../lib/index.js'
import { hashPassword, verifyPassword, requireAuth } from '../../lib/auth.js'

export async function onRequestPost(context) {
  try {
    const authError = await requireAuth(context)
    if (authError) {
      return authError
    }
    const { request } = context
    const body = await request.json()
    const { oldPassword, newPassword, phone } = body

    // 验证必填参数
    const missingFields = validateRequired(body, ['oldPassword', 'newPassword'])
    if (missingFields.length > 0) {
      return createErrorResponse(400, '缺少必要参数', { missing: missingFields })
    }

    // 若传入手机号，必须与当前登录用户一致
    if (phone !== undefined && phone !== context.user.phone) {
      return createErrorResponse(403, '只能重置当前登录账号的密码')
    }

    // 验证新密码长度
    if (newPassword.length < 6) {
      return createErrorResponse(400, '新密码长度至少6位')
    }

    // 必须验证原密码，防止未授权账号接管（短信验证码服务接入前的安全兜底）
    const isValid = await verifyPassword(oldPassword, context.user.password)
    if (!isValid) {
      return createErrorResponse(400, '原密码不正确')
    }

    const db = getDb(context)

    // 对新密码加密
    const hashed = await hashPassword(newPassword)

    // 更新密码
    await db.update('users', {
      password: hashed,
      updated_at: now()
    }, 'id = ?', [context.user.id])

    return createResponse(null, '密码重置成功')
  } catch (error) {
    console.error('Reset password error:', error)
    return createErrorResponse(500, '密码重置失败', error.message)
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
