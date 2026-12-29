// @vitest-environment node
import { createHash } from 'node:crypto'
import { hashPassword, verifyPassword } from '../functions/lib/auth.js'
import { createToken, verifyToken } from '../functions/lib/session.js'
import { createErrorResponse } from '../functions/lib/response.js'

describe('认证与响应安全（真实 lib 模块）', () => {
  const env = { JWT_SECRET: 'test-secret-not-for-production' }

  it('新密码使用 PBKDF2 随机盐，同密码两次哈希不同且均可校验', async () => {
    const first = await hashPassword('neighbor-123')
    const second = await hashPassword('neighbor-123')
    expect(first).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/)
    expect(second).not.toBe(first)
    expect(await verifyPassword('neighbor-123', first)).toBe(true)
    expect(await verifyPassword('neighbor-123', second)).toBe(true)
    expect(await verifyPassword('wrong-pass', first)).toBe(false)
  })

  it('旧格式 64 位 SHA-256 样本可读可校验，并在重新哈希后依然正确', async () => {
    // 旧格式：SHA-256(password + 'linli-salt-2024') 的 64 位十六进制串
    const legacyHash = createHash('sha256').update('oldpass123linli-salt-2024').digest('hex')
    expect(legacyHash).toHaveLength(64)
    expect(await verifyPassword('oldpass123', legacyHash)).toBe(true)
    expect(await verifyPassword('another', legacyHash)).toBe(false)

    // 读取旧格式 → 更新为新格式 → 再次读取校验
    const upgraded = await hashPassword('oldpass123')
    expect(await verifyPassword('oldpass123', upgraded)).toBe(true)
    expect(await verifyPassword('oldpass123', legacyHash)).toBe(true)
  })

  it('JWT 支持非 ASCII 载荷，且伪造 alg 的 token 被拒绝', async () => {
    const token = await createToken({ userId: 'u-1', nickname: '张邻居' }, { env })
    const payload = await verifyToken(token, { env })
    expect(payload.userId).toBe('u-1')
    expect(payload.nickname).toBe('张邻居')

    const [header, body] = token.split('.')
    const forgedHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' }))
      .toString('base64url')
    const forged = `${forgedHeader}.${body}.signature`
    expect(await verifyToken(forged, { env })).toBeNull()
  })

  it('错误响应不透出字符串型内部错误详情，但保留结构化详情', async () => {
    const leaked = await createErrorResponse(500, '服务器内部错误', 'SQLITE_ERROR: no such column')
    const leakedBody = await leaked.json()
    expect(leakedBody.error).not.toContain('SQLITE_ERROR')
    expect(leakedBody.details).toBeUndefined()

    const structured = await createErrorResponse(400, '缺少必填字段', { missing: ['content'] })
    const structuredBody = await structured.json()
    expect(structuredBody.error.details).toEqual({ missing: ['content'] })
  })
})
