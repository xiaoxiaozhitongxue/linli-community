import { ref, computed } from 'vue'
import { getLocation, pickDisplayCommunity, type LocationResult } from '../utils/location'

export function useLocation() {
  const communityName = ref('点击定位')
  const locating = ref(false)
  const locationResult = ref<LocationResult | null>(null)
  const locationError = ref('')

  let lastAutoLocateAt = 0
  let hardResetTimer: ReturnType<typeof setTimeout> | null = null

  /**
   * 格式化后的城市-区域字符串
   * 用于首页 NavBar 展示
 * 格式: "市 · 区" 如 "上海 · 浦东新区"（直辖市名省略“市”，更像自然地点标签）
   */
  const cityDistrict = computed(() => {
    const result = locationResult.value
    if (result && (result.city || result.district)) {
      if (result.city && result.district) {
        const city = result.city.replace(/市$/, '')
        // 部分城市的 locality 与 city 同名（如境外「圣何塞」），只显示一次。
        if (result.district.replace(/市$/, '') === city) return city
        return `${city} · ${result.district}`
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
    locationError.value = ''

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
      locationError.value = err?.message || '暂未获取到位置，可以稍后再试或直接浏览社区'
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
    locationError,
    cityDistrict,
    chooseLocation,
    startAutoLocate,
    cleanup
  }
}
