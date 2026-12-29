// ============================================================================
// 管理员验证接口：POST /api/admin/verify
// 验证用户是否具有管理员权限（is_verified = 1 且 role 具有管理能力）
// ============================================================================
import { getDb } from '../../lib/db.js'
import { createResponse, createErrorResponse } from '../../lib/response.js'
import { requireAdmin } from '../../lib/auth.js'
import { publicPhone } from '../../lib/utils.js'

export async function onRequestPost(context) {
  try {
    const authError = await requireAdmin(context)
    if (authError) {
      return authError
    }
    const user = context.user

    return createResponse({
      user: {
        id: user.id,
        nickname: user.nickname,
        phone: publicPhone(user.phone),
        email: user.email || null,
        role: user.role
      }
    }, '验证成功')
  } catch (error) {
    console.error('Admin verify error:', error)
    return createErrorResponse(500, '验证失败', error.message)
  }
}
