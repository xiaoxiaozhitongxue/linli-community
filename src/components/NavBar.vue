<template>
  <div
    class="navbar"
    :class="{ 'navbar--fixed': fixed }"
  >
    <!-- 默认 slot 模式：自定义全宽内容 -->
    <div v-if="$slots.default" class="navbar-inner navbar-inner--custom">
      <slot />
    </div>

    <!-- 标准三栏布局 -->
    <div v-else class="navbar-inner">
      <!-- 左侧：返回按钮 -->
      <div class="navbar-side navbar-side-left">
        <div
          v-if="showBack"
          class="navbar-back"
          @click="handleBack"
        >
          <AppIcon name="chevron-left" :size="20" />
        </div>
      </div>

      <!-- 中间：标题 -->
      <div class="navbar-title">
        <slot name="title">
          <span class="navbar-title-text">{{ title }}</span>
        </slot>
      </div>

      <!-- 右侧：操作按钮或占位 -->
      <div class="navbar-side navbar-side-right">
        <slot name="action">
          <div
            v-if="actionText"
            class="navbar-action"
            @click="$emit('action-click')"
          >
            {{ actionText }}
          </div>
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppIcon from './AppIcon.vue'

const props = withDefaults(defineProps<{
  title?: string
  showBack?: boolean
  fixed?: boolean
  actionText?: string
  backUrl?: string
}>(), {
  title: '',
  showBack: true,
  fixed: false
})

const emit = defineEmits<{
  'action-click': []
  'back-click': []
}>()

const router = useRouter()

function handleBack() {
  emit('back-click')
  if (props.backUrl) {
    router.push(props.backUrl)
  } else {
    if (window.history.length > 1) {
      router.back()
    }
  }
}
</script>

<style scoped>
.navbar {
  width: 100%;
  background: rgba(249, 244, 235, 0.94);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(230, 220, 204, 0.78);
}

.navbar--fixed {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: var(--z-sticky, 100);
}

@media (min-width: 1024px) {
  .navbar--fixed {
    left: var(--nav-sidebar-width, 220px);
  }
}

.navbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 56px;
  padding: 0 20px;
  padding-top: env(safe-area-inset-top, 0px);
}

.navbar-inner--custom {
  height: auto;
  min-height: 52px;
  padding: env(safe-area-inset-top, 0px) 20px 4px;
}

.navbar-side {
  display: flex;
  align-items: center;
  min-width: 38px;
}

.navbar-side-left {
  justify-content: flex-start;
}

.navbar-side-right {
  justify-content: flex-end;
}

.navbar-back {
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #55341C;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(231, 222, 209, 0.9);
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(31, 43, 38, 0.05);
  transition: background var(--transition-fast), transform var(--transition-fast);
}

.navbar-back:hover {
  background: #FFFFFF;
  transform: translateY(-1px);
}

.navbar-back:active {
  transform: scale(0.95);
}

.navbar-title {
  flex: 1;
  text-align: left;
  overflow: hidden;
  padding: 0 2px;
}

.navbar-title-text {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #55341C;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}

.navbar-action {
  padding: 7px 14px;
  border-radius: 999px;
  background: linear-gradient(135deg, #C9572A, #F38F59);
  color: #FFFFFF;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(201, 87, 42, 0.26);
}

.navbar-action:active {
  transform: scale(0.96);
}
</style>

<style scoped src="../styles/nav-v6.css"></style>
