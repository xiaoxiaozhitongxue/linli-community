import { describe, expect, it } from 'vitest'
import {
  PULL_REFRESH_MAX_DISTANCE,
  PULL_REFRESH_THRESHOLD,
  canStartPull,
  dampenPullDistance,
  getPullIndicatorOffset,
  isPullReady,
  resolvePullAxis,
  resolvePullPhase,
} from './pullRefresh'

describe('pullRefresh pure gesture rules', () => {
  it('只允许单指在页面最顶部开始下拉', () => {
    expect(canStartPull({ scrollY: 0, touchCount: 1, refreshing: false })).toBe(true)
    expect(canStartPull({ scrollY: -0, touchCount: 1, refreshing: false })).toBe(true)
    expect(canStartPull({ scrollY: 1, touchCount: 1, refreshing: false })).toBe(false)
    expect(canStartPull({ scrollY: 0, touchCount: 2, refreshing: false })).toBe(false)
    expect(canStartPull({ scrollY: 0, touchCount: 1, refreshing: true })).toBe(false)
    expect(canStartPull({ scrollY: 0, touchCount: 1, refreshing: false, imagePreviewOpen: true })).toBe(false)
  })

  it('下拉有阻尼与上限，上滑/异常值不产生位移', () => {
    expect(dampenPullDistance(0)).toBe(0)
    expect(dampenPullDistance(-80)).toBe(0)
    expect(dampenPullDistance(Number.NaN)).toBe(0)
    expect(dampenPullDistance(40)).toBe(20)
    expect(dampenPullDistance(124)).toBe(PULL_REFRESH_THRESHOLD)
    expect(dampenPullDistance(10000)).toBe(PULL_REFRESH_MAX_DISTANCE)
  })

  it('距离达到阈值才算可刷新，低于阈值仅跟手', () => {
    expect(isPullReady(PULL_REFRESH_THRESHOLD - 0.1)).toBe(false)
    expect(isPullReady(PULL_REFRESH_THRESHOLD)).toBe(true)
  })

  it('手势方向决策给横向轮播让路，不把微小抖动当纵向', () => {
    expect(resolvePullAxis(2, 3)).toBe('undecided')
    expect(resolvePullAxis(2, 12)).toBe('vertical')
    expect(resolvePullAxis(30, 8)).toBe('horizontal')
    expect(resolvePullAxis(-40, -18)).toBe('horizontal')
    expect(resolvePullAxis(-2, -22)).toBe('vertical')
  })

  it('刷新阶段优先级正确：刷新中 > 已完成 > 可松手 > 下拉', () => {
    expect(resolvePullPhase({ refreshing: false, refreshDone: false, distance: 0 })).toBe('idle')
    expect(resolvePullPhase({ refreshing: false, refreshDone: false, distance: 30 })).toBe('pulling')
    expect(resolvePullPhase({ refreshing: false, refreshDone: false, distance: 62 })).toBe('ready')
    expect(resolvePullPhase({ refreshing: true, refreshDone: false, distance: 0 })).toBe('refreshing')
    expect(resolvePullPhase({ refreshing: false, refreshDone: true, distance: 0 })).toBe('success')
  })

  it('拖动时指示器随位移下移，刷新时停在安全停靠位', () => {
    expect(getPullIndicatorOffset(0, false)).toBe(0)
    expect(getPullIndicatorOffset(40, false)).toBe(29)
    expect(getPullIndicatorOffset(104, false)).toBe(72)
    expect(getPullIndicatorOffset(0, true)).toBe(52)
  })
})
