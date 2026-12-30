/**
 * 首页下拉刷新的纯逻辑约束。
 *
 * 手势只在页面处于最顶部、单指触摸且从顶部开始时才成立；
 * 下拉距离经过阻尼，松手时达到阈值才刷新，避免页面中途误触发。
 */
export const PULL_REFRESH_THRESHOLD = 62
export const PULL_REFRESH_MAX_DISTANCE = 104
export const PULL_REFRESH_RESISTANCE = 0.5
/** 手指纵移超过横向位移的该倍数才锁定为纵向下拉，给横向轮播留出空间。 */
export const PULL_REFRESH_AXIS_LOCK_RATIO = 1.2

export type PullPhase = 'idle' | 'pulling' | 'ready' | 'refreshing' | 'success'

export interface PullStartSnapshot {
  scrollY: number
  touchCount: number
  refreshing: boolean
  imagePreviewOpen?: boolean
}

/** 检测到手指按下时，是否具备开始一次下拉手势的前提。 */
export function canStartPull(snapshot: PullStartSnapshot): boolean {
  return (
    snapshot.touchCount === 1 &&
    snapshot.scrollY <= 0 &&
    !snapshot.refreshing &&
    !snapshot.imagePreviewOpen
  )
}

/** 将原始下拉位移转为带阻尼的页面位移；向上或异常位移一律归零。 */
export function dampenPullDistance(rawDeltaY: number): number {
  if (!Number.isFinite(rawDeltaY) || rawDeltaY <= 0) return 0
  return Math.min(
    PULL_REFRESH_MAX_DISTANCE,
    Math.round(rawDeltaY * PULL_REFRESH_RESISTANCE * 10) / 10
  )
}

export function isPullReady(distance: number): boolean {
  return distance >= PULL_REFRESH_THRESHOLD
}

export type PullAxis = 'horizontal' | 'vertical' | 'undecided'

/** 首位未决方向：横向优先让位给轮播，纵向才进入下拉。 */
export function resolvePullAxis(deltaX: number, deltaY: number): PullAxis {
  const absX = Math.abs(deltaX)
  const absY = Math.abs(deltaY)
  if (absX < 6 && absY < 6) return 'undecided'
  if (absX > 0 && absY > absX * PULL_REFRESH_AXIS_LOCK_RATIO) return 'vertical'
  if (absX > absY) return 'horizontal'
  return absY > absX ? 'vertical' : 'undecided'
}

export function resolvePullPhase(input: {
  refreshing: boolean
  refreshDone: boolean
  distance: number
}): PullPhase {
  if (input.refreshing) return 'refreshing'
  if (input.refreshDone) return 'success'
  if (input.distance <= 0) return 'idle'
  return isPullReady(input.distance) ? 'ready' : 'pulling'
}

/** 指示器在顶部安全区下方的停靠距离，与页面内容位移独立计算。 */
export function getPullIndicatorOffset(distance: number, active: boolean): number {
  if (active) return 52
  return Math.max(0, Math.min(72, Math.round(distance * 0.72)))
}
