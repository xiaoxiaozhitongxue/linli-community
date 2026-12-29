import { ref, computed } from 'vue'
import { getLocation, pickDisplayCommunity, type LocationResult } from '../utils/location'

export function useLocation() {
  const communityName = ref('点击定位')
  const locating = ref(false)
  const locationResult = ref<LocationResult | null>(null)

  let lastAutoLocateAt = 0
  let hardResetTimer: ReturnType<typeof setTimeout> | null = null

  /**
   * 格式化后的城市-区域字符串
   * 用于首页 NavBar 展示
   * 格式: "市-区" 如 "上海市-浦东新区"
   */
  const cityDistrict = computed(() => {
    const result = locationResult.value
    if (result && (result.city || result.district)) {
      if (result.city && result.district) {
        return `${result.city}-${result.district}`
      }
      return result.city || result.district || ''
    }
    if (result?.address) return result.address
    // 只有真实解析结果才展示；定位中/失败时不用注册社区或预设城市冒充当前位置。
    if (!locating.value && communityName.value && communityName.value !== '点击定位') {
      return communityName.value
    }
    return '点击定位'
  })

  async function chooseLocation(opts: { auto?: boolean; registeredCommunity?: string | null } = {}): Promise<LocationResult | null> {
    if (locating.value) return null

    const now = Date.now()
    if (opts.auto && now - lastAutoLocateAt < 60 * 1000) {
      return locationResult.value
    }
    lastAutoLocateAt = now

    locating.value = true
    locationResult.value = null
    communityName.value = '点击定位'

    if (hardResetTimer) clearTimeout(hardResetTimer)
    hardResetTimer = setTimeout(() => {
      if (locating.value) {
        locating.value = false
        if (!communityName.value || communityName.value === '点击定位') {
          communityName.value = '点击定位'
        }
      }
    }, 26000)

    try {
      const result = await getLocation({ forceRefresh: true })
      locationResult.value = result
      const display = pickDisplayCommunity(result, opts.registeredCommunity || null)
      communityName.value = display
      return result
    } catch (err: any) {
      console.warn('[useLocation] 定位失败:', err)
      return null
    } finally {
      locating.value = false
      if (hardResetTimer) {
        clearTimeout(hardResetTimer)
        hardResetTimer = null
      }
    }
  }

  function startAutoLocate(registeredCommunity?: string | null) {
    // registeredCommunity 仅保留参数兼容，不再作为定位结果的占位展示。
    void registeredCommunity
    chooseLocation({ auto: true }).catch((err) => {
      console.warn('[useLocation] 自动定位出错:', err)
    })
  }

  function cleanup() {
    if (hardResetTimer) {
      clearTimeout(hardResetTimer)
      hardResetTimer = null
    }
  }

  return {
    communityName,
    locating,
    locationResult,
    cityDistrict,
    chooseLocation,
    startAutoLocate,
    cleanup
  }
}
