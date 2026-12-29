import {
  createResponse,
  createErrorResponse,
  getDb,
  requireAuth,
  now
} from '../../../lib/index.js'


export async function onRequestPost(context) {
  try {
    const authError = await requireAuth(context)
    if (authError) {
      return authError
    }

    const { id } = context.params
    const user = context.user
    const db = getDb(context)

    const activity = await db.get('SELECT * FROM activities WHERE id = ?', [id])
    if (!activity) {
      return createErrorResponse(404, '活动不存在')
    }

    if (activity.status !== 'upcoming' && activity.status !== 'ongoing') {
      return createErrorResponse(400, '活动已结束或已取消')
    }

    const participantId = crypto.randomUUID()
    // 单条条件 INSERT，避免并发重复报名/超员；current_participants 由数据库触发器维护。
    const insertResult = await db.run(`
      INSERT INTO activity_participants (id, activity_id, user_id, joined_at, status)
      SELECT ?, ?, ?, ?, 'registered'
      WHERE NOT EXISTS (
        SELECT 1 FROM activity_participants WHERE activity_id = ? AND user_id = ?
      )
      AND (SELECT current_participants FROM activities WHERE id = ?)
          < COALESCE((SELECT max_participants FROM activities WHERE id = ?), 999999)
    `, [participantId, id, user.id, now(), id, user.id, id, id])

    if (!insertResult?.meta?.changes) {
      const existingParticipant = await db.get(
        'SELECT id FROM activity_participants WHERE activity_id = ? AND user_id = ?',
        [id, user.id]
      )
      return createErrorResponse(400, existingParticipant ? '已报名该活动' : '活动名额已满')
    }

    const participant = await db.get(`
      SELECT * FROM activity_participants WHERE id = ?
    `, [participantId])

    return createResponse(participant, '报名成功')
  } catch (error) {
    console.error('Join activity error:', error)
    return createErrorResponse(500, '报名失败', error.message)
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
