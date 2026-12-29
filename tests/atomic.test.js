// @vitest-environment node
import { createToken } from '../functions/lib/session.js'
import { onRequestPost as acceptTask } from '../functions/api/tasks/[id]/accept.js'
import { onRequestPost as completeTask } from '../functions/api/tasks/[id]/complete.js'

const env = { JWT_SECRET: 'test-secret-not-for-production' }

function makeFakeD1({ taskRow, runChanges = 1, batchChanges = 1 }) {
  const statements = []
  const db = {
    prepare(sql) {
      const stmt = {
        params: [],
        bind(...params) {
          this.params = params
          return this
        },
        async first() {
          statements.push({ sql, params: this.params, kind: 'first' })
          if (sql.includes('FROM users WHERE id')) return { id: 'helper-1', nickname: '邻居' }
          if (sql.includes('SELECT status, helper_id')) return { status: 'in_progress', helper_id: 'other' }
          return taskRow
        },
        async all() {
          statements.push({ sql, params: this.params, kind: 'all' })
          return { results: [taskRow] }
        },
        async run() {
          statements.push({ sql, params: this.params, kind: 'run' })
          return { meta: { changes: runChanges } }
        }
      }
      return stmt
    },
    async batch(stmts) {
      statements.push({ sql: 'BATCH', params: stmts.length, kind: 'batch' })
      return stmts.map(() => ({ meta: { changes: batchChanges } }))
    }
  }
  return { db, statements }
}

async function makeContext(db, userId) {
  const token = await createToken({ userId }, { env })
  return {
    env: { ...env, DB: db },
    params: { id: 'task-1' },
    request: new Request('http://localhost/api/tasks/task-1/accept', {
      headers: { Authorization: `Bearer ${token}` }
    })
  }
}

const pendingTask = {
  id: 'task-1', user_id: 'owner-1', title: '帮我取快递', status: 'pending',
  helper_id: null, creator_nickname: '发布者', creator_avatar: '', creator_credit_score: 100,
  creator_is_verified: 0, creator_community: 'A', helper_nickname: null, helper_avatar: null,
  helper_credit_score: null, helper_is_verified: null
}

describe('任务接单 / 完成原子性（真实 API handler）', () => {
  it('接单使用带 status 条件的 UPDATE，不再先查后改', async () => {
    const { db, statements } = makeFakeD1({ taskRow: pendingTask, runChanges: 1 })
    const res = await acceptTask(await makeContext(db, 'helper-1'))
    expect(res.status).toBe(200)
    const update = statements.find(s => s.kind === 'run')
    expect(update.sql).toContain("status = 'pending' AND helper_id IS NULL")
    expect(update.params).toContain('helper-1')
  })

  it('并发接单失败时返回已被接单，不覆盖任务', async () => {
    const { db, statements } = makeFakeD1({ taskRow: pendingTask, runChanges: 0 })
    const res = await acceptTask(await makeContext(db, 'helper-1'))
    expect(res.status).toBe(400)
    expect((await res.json()).error.message).toContain('已被其他用户接单')
    expect(statements.filter(s => s.kind === 'run')).toHaveLength(1)
  })

  it('完成任务在单批次内条件更新任务并加信用分', async () => {
    const { db, statements } = makeFakeD1({
      taskRow: { ...pendingTask, status: 'in_progress', helper_id: 'helper-1' },
      batchChanges: 1
    })
    const res = await completeTask(await makeContext(db, 'helper-1'))
    expect(res.status).toBe(200)
    const batch = statements.find(s => s.kind === 'batch')
    expect(batch.params).toBe(2)
  })

  it('完成状态竞争失败时不加分', async () => {
    const { db, statements } = makeFakeD1({
      taskRow: { ...pendingTask, status: 'in_progress', helper_id: 'helper-1' },
      batchChanges: 0
    })
    const res = await completeTask(await makeContext(db, 'helper-1'))
    expect(res.status).toBe(400)
    expect(statements.find(s => s.kind === 'batch')).toBeDefined()
  })
})
