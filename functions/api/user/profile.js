import {
  createResponse,
  createErrorResponse,
  getDb,
  now,
  normalizeEmail,
  toPublicUser,
  requireAuth
} from '../../lib/index.js'

export async function onRequestGet(context) {
  try {
    const authError = await requireAuth(context)
    if (authError) {
      return authError
    }

    const user = context.user

    const safeUser = toPublicUser(user, true)

    return createResponse(safeUser, '获取用户资料成功')
  } catch (error) {
    console.error('Get profile error:', error)
    return createErrorResponse(500, '获取用户资料失败', error.message)
  }
}

export async function onRequestPut(context) {
  try {
    const authError = await requireAuth(context)
    if (authError) {
      return authError
    }

    const user = context.user
    const { request } = context
    const body = await request.json()

    const allowedFields = [
      'nickname', 'avatar', 'gender', 'birthday',
      'community', 'address', 'bio'
    ]

    const updateData = {
      updated_at: now()
    }

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    }

    if (updateData.gender && !['male', 'female', 'other'].includes(updateData.gender)) {
      return createErrorResponse(400, '性别值无效')
    }

    const db = getDb(context)
    await db.update('users', updateData, 'id = ?', [user.id])

    const updatedUser = await db.get('SELECT * FROM users WHERE id = ?', [user.id])

    const safeUser = toPublicUser(updatedUser, true)

    return createResponse(safeUser, '更新用户资料成功')
  } catch (error) {
    console.error('Update profile error:', error)
    return createErrorResponse(500, '更新用户资料失败', error.message)
  }
}

export function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  })
}
