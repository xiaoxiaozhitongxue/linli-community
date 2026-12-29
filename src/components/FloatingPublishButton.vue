<template>
  <div class="floating-publish-container" :class="{ 'is-home': route.path === '/pages/index/index' }" @click.stop>
    <!-- 遮罩层 -->
    <div
      v-if="isExpanded"
      class="mask-overlay"
      @click.stop="closeMenu"
    ></div>

    <!-- 选项菜单 -->
    <transition name="menu-expand" @before-enter="onBeforeEnter" @after-enter="onAfterEnter" @before-leave="onBeforeLeave" @after-leave="onAfterLeave">
      <div v-if="isExpanded" class="publish-menu" role="menu" aria-label="选择要发布的内容" @click.stop>
        <button
          v-for="(item, index) in menuItems"
          :key="item.id"
          type="button"
          role="menuitem"
          class="menu-item"
          :style="{ transitionDelay: `${index * 50}ms`, animationDelay: `${index * 50}ms` }"
          @click.stop="handleMenuItemClick(item)"
        >
          <span class="menu-icon-wrap" :class="`tone-${item.id}`">
            <AppIcon class="menu-icon" :name="item.icon" :size="19" />
          </span>
          <span class="menu-copy">
            <span class="menu-label">{{ item.label }}</span>
            <span class="menu-desc">{{ item.desc }}</span>
          </span>
        </button>
      </div>
    </transition>

    <!-- 主按钮：胶囊形，展开时图标旋转为关闭符号 -->
    <button
      type="button"
      class="main-button"
      :class="{ expanded: isExpanded }"
      :aria-expanded="isExpanded"
      aria-haspopup="menu"
      :aria-label="isExpanded ? '收起发布菜单' : '发布内容'"
      @click.stop="toggleMenu"
    >
      <AppIcon class="main-icon" name="plus" :size="22" :class="{ rotated: isExpanded }" />
      <span class="main-text">{{ isExpanded ? '收起' : '发布' }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from './AppIcon.vue'

const route = useRoute()

const emit = defineEmits<{
  (e: 'publish-post'): void
  (e: 'publish-activity'): void
  (e: 'publish-help'): void
}>()

const isExpanded = ref(false)
const isAnimating = ref(false)
const isTransitioning = ref(false)

const menuItems = [
  { id: 'post', label: '发布动态', desc: '分享身边的新鲜事', icon: 'pencil' },
  { id: 'activity', label: '发布活动', desc: '召集邻居一起参与', icon: 'calendar' },
  { id: 'help', label: '发布互助', desc: '需要帮忙或搭把手', icon: 'handshake' }
]

let toggleTimeout: ReturnType<typeof setTimeout> | null = null

const toggleMenu = () => {
  if (isAnimating.value || isTransitioning.value) return

  if (toggleTimeout) return
  toggleTimeout = setTimeout(() => {
    toggleTimeout = null
  }, 300)

  isTransitioning.value = true
  isExpanded.value = !isExpanded.value
}

const closeMenu = () => {
  if (isAnimating.value || isTransitioning.value) return
  isTransitioning.value = true
  isExpanded.value = false
}

const onBeforeEnter = () => {
  isAnimating.value = true
}

const onAfterEnter = () => {
  isAnimating.value = false
  isTransitioning.value = false
}

const onBeforeLeave = () => {
  isAnimating.value = true
}

const onAfterLeave = () => {
  isAnimating.value = false
  isTransitioning.value = false
}

const handleMenuItemClick = (item: { id: string }) => {
  if (isAnimating.value) return

  nextTick(() => {
    closeMenu()
    switch (item.id) {
      case 'post':
        emit('publish-post')
        break
      case 'activity':
        emit('publish-activity')
        break
      case 'help':
        emit('publish-help')
        break
    }
  })
}
</script>

<style scoped>
.floating-publish-container {
  position: fixed;
  right: 20px;
  bottom: calc(82px + env(safe-area-inset-bottom));
  z-index: var(--z-fab);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  isolation: isolate;
  opacity: 1;
  visibility: visible;
}

/* 桌面端：没有底部导航栏，胶囊落在右下角 */
@media (min-width: 1024px) {
  .floating-publish-container {
    right: calc(32px + env(safe-area-inset-right));
    bottom: 28px;
  }
}

/* 移动端首页已把「分享此刻」放进首屏服务坞；去掉重复悬浮按钮，把动态区完整让出来。 */
@media (max-width: 767px) {
  .floating-publish-container.is-home {
    display: none;
  }
}

.mask-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-fab-mask);
  background: rgba(43, 33, 27, 0.4);
  backdrop-filter: blur(3px);
  cursor: default;
  will-change: opacity;
  transition: opacity var(--transition-smooth);
}

.publish-menu {
  position: relative;
  z-index: var(--z-fab-menu);
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 14px;
  pointer-events: auto;
  will-change: transform, opacity;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 190px;
  min-height: var(--touch-min-size);
  padding: 10px 18px 10px 10px;
  border: 1px solid rgba(237, 230, 218, 0.9);
  border-radius: 18px;
  background: #FFFDF8;
  box-shadow: 0 12px 30px rgba(103, 62, 32, 0.14);
  font: inherit;
  text-align: left;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  opacity: 1;
  transform: translateY(0);
  will-change: transform, box-shadow;
  transition: transform var(--transition-normal), box-shadow var(--transition-normal), border-color var(--transition-normal);
}

.menu-item:hover {
  border-color: #FFD3B6;
  transform: translateY(-3px);
  box-shadow: 0 16px 34px rgba(103, 62, 32, 0.18);
}

.menu-item:active {
  transform: translateY(-1px) scale(0.98);
}

.menu-item:focus-visible {
  outline: 3px solid rgba(155, 91, 45, 0.24);
  outline-offset: 2px;
}

.menu-expand-enter-active {
  transition: all var(--transition-expand);
}

.menu-expand-leave-active {
  transition: all var(--transition-collapse);
}

.menu-expand-enter-from {
  opacity: 0;
  transform: translateY(16px) scale(0.92);
}

.menu-expand-enter-to {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.menu-expand-leave-from {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.menu-expand-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.95);
}

.menu-icon-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 12px;
}

.tone-post {
  background: #FFE9D9;
  color: #B85226;
}

.tone-activity {
  background: #F9F3EF;
  color: #9B5B2D;
}

.tone-help {
  background: #F9F3EF;
  color: #9B5B2D;
}

.menu-icon {
  color: currentColor;
  line-height: 1;
}

.menu-copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  line-height: 1.3;
}

.menu-label {
  color: var(--color-text-primary);
  font-size: 14px;
  font-weight: 700;
}

.menu-desc {
  color: #A48670;
  font-size: 11px;
  font-weight: 400;
}

.main-button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 54px;
  padding: 0 22px 0 18px;
  overflow: hidden;
  border: none;
  border-radius: var(--radius-full);
  background: linear-gradient(135deg, #F4955F 0%, #D15E30 100%);
  color: #FFFDF8;
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.06em;
  box-shadow: var(--shadow-fab);
  cursor: pointer;
  touch-action: manipulation;
  opacity: 1;
  backface-visibility: hidden;
  transition: transform var(--transition-normal), background var(--transition-normal);
}

.main-button::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.3) 0%, transparent 70%);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--transition-normal);
}

@media (hover: hover) and (pointer: fine) {
  .main-button:hover {
    transform: translateY(-3px) scale(1.03);
    box-shadow: var(--shadow-fab-hover);
  }

  .main-button:hover::before {
    opacity: 1;
  }
}

.main-button:active {
  transform: translateY(0) scale(0.97);
  box-shadow: var(--shadow-fab);
}

.main-button:focus-visible {
  outline: 3px solid rgba(155, 91, 45, 0.3);
  outline-offset: 3px;
}

.main-button.expanded {
  background: linear-gradient(135deg, #673E20 0%, #A76635 100%);
  box-shadow: 0 14px 30px rgba(103, 62, 32, 0.26), 0 4px 12px rgba(62, 45, 33, 0.12);
}

.main-button.expanded:hover {
  transform: translateY(-3px) scale(1.03);
}

.main-icon {
  position: relative;
  z-index: 1;
  color: #FFFDF8;
  line-height: 1;
  transition: transform var(--transition-spring);
}

/* 修复：原先这里写死 rotate(0deg)，展开时加号不变关闭符号 */
.main-icon.rotated {
  transform: rotate(135deg);
}

.main-text {
  position: relative;
  z-index: 1;
  color: #FFFDF8;
  line-height: 1;
}
</style>
