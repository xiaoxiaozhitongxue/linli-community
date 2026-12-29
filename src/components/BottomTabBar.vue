<template>
  <nav class="bottom-tab-bar" aria-label="底部导航">
    <div class="tab-bar-inner">
      <button
        v-for="tab in tabs"
        :key="tab.path"
        type="button"
        class="tab-item"
        :class="{ active: isActive(tab.path) }"
        :aria-current="isActive(tab.path) ? 'page' : undefined"
        :aria-label="tab.path === HOME_PATH ? '首页，双击刷新首页内容' : tab.name"
        :title="tab.path === HOME_PATH ? '双击刷新首页' : undefined"
        @click="handleTabClick(tab.path)"
      >
        <AppIcon class="tab-icon" :name="tab.icon" :size="23" />
        <span class="tab-label">{{ tab.name }}</span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { switchTab as switchTabUtil } from '../utils/router'
import { HOME_DOUBLE_TAP_MS, isDoubleActivation, requestHomeRefresh } from '../utils/homeRefresh'
import AppIcon from './AppIcon.vue'

const router = useRouter()
const route = useRoute()

const currentPath = computed(() => route.path)

const isActive = (path: string) => currentPath.value === path || currentPath.value.startsWith(path + '/')

const tabs = [
  {
    name: '首页',
    icon: 'home',
    path: '/pages/index/index'
  },
  {
    name: '互助',
    icon: 'handshake',
    path: '/pages/ai-helper/index'
  },
  {
    name: '消息',
    icon: 'message',
    path: '/pages/messages/index'
  },
  {
    name: '我的',
    icon: 'user',
    path: '/pages/profile/index'
  }
]

const HOME_PATH = '/pages/index/index'
let lastHomeActivationAt = 0

const handleTabClick = (path: string) => {
  if (path !== HOME_PATH) {
    lastHomeActivationAt = 0
    switchTabUtil(path)
    return
  }

  // 从其他页面点首页：先正常切回首页，不把切页的第二次点击误判成刷新。
  if (route.path !== HOME_PATH) {
    lastHomeActivationAt = 0
    switchTabUtil(path)
    return
  }

  const now = performance.now()
  if (isDoubleActivation(lastHomeActivationAt, now, HOME_DOUBLE_TAP_MS)) {
    lastHomeActivationAt = 0
    requestHomeRefresh()
    return
  }
  lastHomeActivationAt = now
}
</script>

<style scoped>
/* 悬浮玻璃胶囊：让页面内容在底部透出一口气，而不是被一条白栏截断 */
.bottom-tab-bar {
  position: fixed;
  bottom: calc(10px + env(safe-area-inset-bottom));
  left: 50%;
  z-index: var(--z-tabbar);
  width: calc(100% - 28px);
  max-width: 480px;
  border: 1px solid rgba(236, 219, 207, 0.94);
  border-radius: 26px;
  background: #FFFDF8;
  box-shadow: 0 12px 32px rgba(92, 54, 26, 0.14), 0 2px 6px rgba(92, 54, 26, 0.07);
  transform: translateX(-50%);
  contain: layout style;
}

.tab-bar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 62px;
  padding: 5px 7px;
}

.tab-item {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 52px;
  margin: 0 2px;
  padding: 5px 4px;
  border: none;
  border-radius: 18px;
  background: transparent;
  font: inherit;
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.22s ease, transform 0.22s ease;
}

.tab-item:active {
  transform: scale(0.94);
}

.tab-item:focus-visible {
  outline: 2px solid rgba(155, 91, 45, 0.38);
  outline-offset: -1px;
}

.tab-item.active {
  background: linear-gradient(180deg, #FBF6F2 0%, #F6EAE1 100%);
}

.tab-icon {
  color: #A98D78;
  transition: color 0.22s ease, transform 0.22s ease;
}

.tab-item.active .tab-icon {
  color: var(--color-primary);
  transform: translateY(-1px);
}

.tab-label {
  color: #A98D78;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  transition: color 0.22s ease;
}

.tab-item.active .tab-label {
  color: #895025;
  font-weight: 700;
}

.tab-item.active::before {
  content: '';
  position: absolute;
  top: 3px;
  left: 50%;
  width: 18px;
  height: 3px;
  border-radius: 999px;
  background: #E8844D;
  transform: translateX(-50%);
}

@media (prefers-reduced-motion: reduce) {
  .tab-item,
  .tab-icon,
  .tab-label {
    transition: none;
  }
}
</style>
