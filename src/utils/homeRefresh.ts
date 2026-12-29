/** 首页刷新的跨组件事件与双击判定（底栏「首页」 -> 首页事件监听）。 */
export const HOME_REFRESH_EVENT = 'linli:home-refresh'
export const HOME_DOUBLE_TAP_MS = 320

export function isDoubleActivation(
  previousAt: number,
  currentAt: number,
  intervalMs: number = HOME_DOUBLE_TAP_MS
): boolean {
  return previousAt > 0 && currentAt >= previousAt && currentAt - previousAt <= intervalMs
}

/** 请求当前首页刷新；首页负责真正的数据拉取、错误处理和状态反馈。 */
export function requestHomeRefresh(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(HOME_REFRESH_EVENT))
}

export function onHomeRefresh(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const listener = () => handler()
  window.addEventListener(HOME_REFRESH_EVENT, listener)
  return () => window.removeEventListener(HOME_REFRESH_EVENT, listener)
}
