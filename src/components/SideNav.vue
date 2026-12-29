<template>
  <nav class="side-nav" aria-label="主导航">
    <div class="nav-brand" role="button" tabindex="0" @click="switchToTab('/pages/index/index')" @keydown.enter="switchToTab('/pages/index/index')">
      <span class="brand-mark">
        <AppIcon class="brand-icon" name="community" :size="24" />
      </span>
      <span class="brand-copy">
        <span class="brand-name">邻里社区</span>
        <span class="brand-tagline">让附近的人更近一点</span>
      </span>
    </div>

    <div class="nav-section-label">邻里导航</div>

    <div class="nav-items">
      <button
        v-for="item in navItems"
        :key="item.path"
        type="button"
        class="nav-item"
        :class="{ active: isActive(item.path) }"
        :aria-current="isActive(item.path) ? 'page' : undefined"
        @click="switchToTab(item.path)"
      >
        <AppIcon class="nav-item-icon" :name="item.icon" :size="22" />
        <span class="nav-item-label">{{ item.label }}</span>
      </button>
    </div>

    <div class="nav-footer">
      <div v-if="isLoggedIn" class="user-info">
        <div class="user-avatar-wrap">
          <img v-if="userAvatar" :src="userAvatar" class="user-avatar" alt="我的头像" />
          <span v-else class="user-avatar-placeholder">{{ userName?.charAt(0) || 'U' }}</span>
        </div>
        <div class="user-copy">
          <span class="user-name">{{ userName || '用户' }}</span>
          <span class="user-caption">欢迎回来，邻居</span>
        </div>
      </div>
      <button v-else type="button" class="login-entry" @click="goToLogin">
        <AppIcon class="login-icon" name="lock" :size="18" />
        <span>登录 / 加入社区</span>
        <AppIcon class="login-arrow" name="arrow-right" :size="15" />
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '../store'
import { navigateTo } from '../utils/router'
import AppIcon from './AppIcon.vue'

const router = useRouter()
const route = useRoute()
const { isLoggedIn, user } = useAuth()

const currentPath = computed(() => route.path)

const userName = computed(() => user.value?.nickname || '')
const userAvatar = computed(() => user.value?.avatar || '')

const navItems = [
  { path: '/pages/index/index', icon: 'home', label: '首页' },
  { path: '/pages/ai-helper/index', icon: 'handshake', label: '互助' },
  { path: '/pages/messages/index', icon: 'message', label: '消息' },
  { path: '/pages/profile/index', icon: 'user', label: '我的' }
]

function isActive(path: string): boolean {
  return currentPath.value === path || currentPath.value.startsWith(path + '/')
}

function switchToTab(path: string) {
  if (isActive(path)) return
  router.replace(path)
}

function goToLogin() {
  navigateTo('/pages/login/index')
}
</script>

<style scoped>
.side-nav {
  position: fixed;
  top: 0;
  left: 0;
  z-index: var(--z-sticky, 200);
  display: flex;
  flex-direction: column;
  width: var(--nav-sidebar-width, 220px);
  height: 100vh;
  overflow: hidden;
  background:
    radial-gradient(240px 180px at 108% 0%, rgba(247, 172, 116, 0.16), transparent 72%),
    linear-gradient(180deg, #7A4822 0%, #673B1B 52%, #512F15 100%);
  color: #fdf7e8;
  user-select: none;
  border-right: 1px solid rgba(244, 230, 219, 0.09);
  box-shadow: 8px 0 36px rgba(66, 37, 15, 0.22);
}

.side-nav::before {
  content: '';
  position: absolute;
  top: -96px;
  right: -120px;
  width: 280px;
  height: 280px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(231, 178, 107, 0.15), transparent 68%);
  pointer-events: none;
}

.side-nav::after {
  content: '';
  position: absolute;
  bottom: 72px;
  left: -130px;
  width: 240px;
  height: 240px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(220, 165, 123, 0.12), transparent 68%);
  pointer-events: none;
}

.nav-brand {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 28px 22px 22px;
  cursor: pointer;
  outline: none;
}

.nav-brand:focus-visible {
  border-radius: 18px;
  box-shadow: inset 0 0 0 2px rgba(245, 210, 152, 0.6);
}

.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(255, 235, 199, 0.34);
  border-radius: 15px;
  background: linear-gradient(145deg, #d58a5e 0%, #bf6844 68%, #a45335 100%);
  color: #fff8e9;
  box-shadow: 0 10px 22px rgba(9, 33, 26, 0.32), inset 0 1px 0 rgba(255, 241, 215, 0.34);
}

.brand-icon {
  color: #fff7e5;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}

.brand-name {
  color: #fff9ec;
  font-family: var(--font-display, 'Noto Serif SC', 'Songti SC', 'STZhongsong', serif);
  font-size: 19px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.brand-tagline {
  margin-top: 4px;
  color: rgba(246, 232, 203, 0.58);
  font-size: 10.5px;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.nav-section-label {
  position: relative;
  z-index: 1;
  padding: 20px 28px 8px;
  color: rgba(238, 222, 188, 0.44);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.18em;
}

.nav-items {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 6px 14px 12px;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 13px 16px;
  border: 1px solid transparent;
  border-radius: 15px;
  background: transparent;
  color: rgba(247, 238, 218, 0.72);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.25s ease, color 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease;
}

.nav-item:hover {
  background: rgba(250, 240, 232, 0.085);
  color: #fffaf0;
  transform: translateX(2px);
}

.nav-item:focus-visible {
  outline: 2px solid rgba(235, 190, 155, 0.82);
  outline-offset: 2px;
}

.nav-item.active {
  border-color: rgba(239, 200, 170, 0.25);
  background: linear-gradient(135deg, rgba(206, 128, 69, 0.36) 0%, rgba(255, 157, 103, 0.13) 100%);
  color: #fff9eb;
  box-shadow: inset 0 1px 0 rgba(250, 240, 233, 0.16), 0 8px 20px rgba(59, 31, 11, 0.18);
  transform: none;
}

.nav-item.active::after {
  content: '';
  width: 6px;
  height: 6px;
  margin-left: auto;
  border-radius: 50%;
  background: #ffab73;
  box-shadow: 0 0 0 4px rgba(255, 171, 115, 0.19);
  flex-shrink: 0;
}

.nav-item-icon {
  flex-shrink: 0;
  width: 24px;
  color: inherit;
  text-align: center;
  transition: color 0.25s ease;
}

.nav-item-label {
  color: inherit;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.03em;
}

.nav-item.active .nav-item-icon {
  color: #ffd0a8;
}

.nav-item.active .nav-item-label {
  color: #fff9eb;
  font-weight: 700;
}

.nav-footer {
  position: relative;
  z-index: 1;
  padding: 16px 14px 22px;
  border-top: 1px solid rgba(243, 229, 219, 0.10);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.07);
}

.user-avatar-wrap {
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  overflow: hidden;
  border: 2px solid rgba(255, 255, 255, 0.24);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
}

.user-avatar {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: linear-gradient(145deg, #d9986d, #b8603e);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
}

.user-copy {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 2px;
  min-width: 0;
  line-height: 1.25;
}

.user-name {
  color: rgba(255, 255, 255, 0.94);
  font-size: 13.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-caption {
  color: rgba(255, 255, 255, 0.46);
  font-size: 10.5px;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.login-entry {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid rgba(247, 236, 227, 0.16);
  border-radius: 16px;
  background: rgba(249, 241, 235, 0.075);
  color: #fff8e8;
  font: inherit;
  font-size: 13.5px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}

.login-entry:hover {
  border-color: rgba(255, 174, 120, 0.46);
  background: rgba(255, 166, 111, 0.13);
  transform: translateY(-1px);
}

.login-entry:focus-visible {
  outline: 2px solid rgba(235, 190, 155, 0.82);
  outline-offset: 2px;
}

.login-icon {
  flex-shrink: 0;
  color: #ffd0a8;
}

.login-arrow {
  flex-shrink: 0;
  margin-left: auto;
  color: rgba(255, 255, 255, 0.55);
}
</style>

<style scoped src="../styles/sidenav-v6.css"></style>
