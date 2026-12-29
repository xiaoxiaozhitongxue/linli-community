import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  HOME_DOUBLE_TAP_MS,
  isDoubleActivation,
  onHomeRefresh,
  requestHomeRefresh,
} from './homeRefresh'

describe('homeRefresh', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('两次激活间隔在阈值内才判定为双击', () => {
    expect(isDoubleActivation(0, 100)).toBe(false)
    expect(isDoubleActivation(1000, 1000 + HOME_DOUBLE_TAP_MS)).toBe(true)
    expect(isDoubleActivation(1000, 1000 + HOME_DOUBLE_TAP_MS + 1)).toBe(false)
    expect(isDoubleActivation(1000, 999)).toBe(false)
  })

  it('请求首页刷新会通知监听者，取消订阅后不再触发', () => {
    const handler = vi.fn()
    const off = onHomeRefresh(handler)
    requestHomeRefresh()
    expect(handler).toHaveBeenCalledTimes(1)
    off()
    requestHomeRefresh()
    expect(handler).toHaveBeenCalledTimes(1)
  })
})
