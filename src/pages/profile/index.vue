<template>
  <div class="page">
    <!-- 顶部个人信息 - 酷安风格 -->
    <div class="profile-header">
      <div class="profile-hero">
      <div class="profile-main" v-if="isLoggedIn">
        <div class="avatar-wrap" v-if="user?.avatar" @click="goToEditProfile">
          <img class="profile-avatar" :src="user?.avatar" />
        </div>
        <div v-else class="profile-avatar avatar-placeholder" @click="goToEditProfile">{{ (user?.nickname || '邻').charAt(0) }}</div>
        <div class="profile-info">
          <div class="profile-name-row">
            <div class="profile-name">{{ user?.nickname || '用户' }}</div>
            <button type="button" class="profile-edit-btn" @click.stop="goToEditProfile">
              <AppIcon name="edit" :size="14" />
              <span>编辑</span>
            </button>
          </div>
          <span class="profile-desc">{{ user?.bio || '快来完善个人资料吧' }}</span>
          <div class="profile-location">
            <AppIcon name="community" :size="13" />
            {{ user?.community || '未设置' }}
          </div>
        </div>
      </div>

      <!-- 未登录状态 -->
      <div class="profile-main" @click="goToLogin" v-else>
        <div class="profile-avatar avatar-placeholder">邻</div>
        <div class="profile-info">
          <div class="profile-name">点击登录</div>
          <span class="profile-desc">登录后享受完整服务</span>
        </div>
      </div>

      <!-- 数据统计 - 三栏毛玻璃卡片 -->
      <div class="stats-row" v-if="isLoggedIn">
        <div class="stat-item">
          <span class="stat-value">{{ user?.credit_score || 0 }}</span>
          <span class="stat-label">信用分</span>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-item" @click="goToPublishedTasks">
          <span class="stat-value">{{ taskStats.published.all }}</span>
          <span class="stat-label">发布</span>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-item" @click="goToAcceptedTasks">
          <span class="stat-value">{{ taskStats.accepted.all }}</span>
          <span class="stat-label">接受</span>
        </div>
      </div>
      </div>
    </div>

    <div class="content" v-if="isLoggedIn">
      <!-- 互助任务概览 -->
      <div class="menu-section">
        <div class="menu-section-title">互助任务</div>
        <div class="menu-card">
          <div class="menu-list-item" @click="goToMyTasks('pending')">
            <div class="menu-list-left">
              <span class="menu-icon menu-icon--green"><AppIcon name="clock" :size="18" /></span>
              <span class="menu-list-text">待接单</span>
            </div>
            <div class="menu-list-right">
              <span class="menu-list-count info">{{ taskStats.published.pending }}</span>
              <span class="menu-list-arrow"><AppIcon name="chevron-right" :size="16" /></span>
            </div>
          </div>
          <div class="menu-list-divider"></div>
          <div class="menu-list-item" @click="goToMyTasks('in_progress')">
            <div class="menu-list-left">
              <span class="menu-icon menu-icon--amber"><AppIcon name="activity" :size="18" /></span>
              <span class="menu-list-text">进行中</span>
            </div>
            <div class="menu-list-right">
              <span class="menu-list-count warning">{{ taskStats.published.in_progress }}</span>
              <span class="menu-list-arrow"><AppIcon name="chevron-right" :size="16" /></span>
            </div>
          </div>
          <div class="menu-list-divider"></div>
          <div class="menu-list-item" @click="goToMyTasks('completed')">
            <div class="menu-list-left">
              <span class="menu-icon menu-icon--green"><AppIcon name="check" :size="18" /></span>
              <span class="menu-list-text">已完成</span>
            </div>
            <div class="menu-list-right">
              <span class="menu-list-count success">{{ taskStats.published.completed }}</span>
              <span class="menu-list-arrow"><AppIcon name="chevron-right" :size="16" /></span>
            </div>
          </div>
        </div>
      </div>

      <!-- 内容管理 -->
      <div class="menu-section">
        <div class="menu-section-title">内容管理</div>
        <div class="menu-card">
          <div class="menu-list-item" @click="goToMyPosts">
            <div class="menu-list-left">
              <span class="menu-icon menu-icon--orange"><AppIcon name="edit" :size="18" /></span>
              <span class="menu-list-text">我的动态</span>
            </div>
            <div class="menu-list-right">
              <span class="menu-list-arrow"><AppIcon name="chevron-right" :size="16" /></span>
            </div>
          </div>
          <div class="menu-list-divider"></div>
          <div class="menu-list-item" @click="goToMyActivities">
            <div class="menu-list-left">
              <span class="menu-icon menu-icon--rose"><AppIcon name="calendar" :size="18" /></span>
              <span class="menu-list-text">我的活动</span>
            </div>
            <div class="menu-list-right">
              <span class="menu-list-arrow"><AppIcon name="chevron-right" :size="16" /></span>
            </div>
          </div>
        </div>
      </div>

      <!-- 个人设置 -->
      <div class="menu-section">
        <div class="menu-section-title">账号与设置</div>
        <div class="menu-card">
          <div class="menu-list-item" @click="goToMessages">
            <div class="menu-list-left">
              <span class="menu-icon menu-icon--blue"><AppIcon name="bell" :size="18" /></span>
              <span class="menu-list-text">消息中心</span>
            </div>
            <div class="menu-list-right">
              <span class="menu-list-arrow"><AppIcon name="chevron-right" :size="16" /></span>
            </div>
          </div>
          <div class="menu-list-divider"></div>
          <div class="menu-list-item" @click="goToPrivacy">
            <div class="menu-list-left">
              <span class="menu-icon menu-icon--violet"><AppIcon name="shield" :size="18" /></span>
              <span class="menu-list-text">隐私设置</span>
            </div>
            <div class="menu-list-right">
              <span class="menu-list-arrow"><AppIcon name="chevron-right" :size="16" /></span>
            </div>
          </div>
          <div class="menu-list-divider"></div>
          <div class="menu-list-item" @click="goToAbout">
            <div class="menu-list-left">
              <span class="menu-icon menu-icon--amber"><AppIcon name="info" :size="18" /></span>
              <span class="menu-list-text">关于我们</span>
            </div>
            <div class="menu-list-right">
              <span class="menu-list-arrow"><AppIcon name="chevron-right" :size="16" /></span>
            </div>
          </div>
        </div>
      </div>

      <!-- 退出登录 -->
      <button type="button" class="logout-btn" @click="logout">
        <AppIcon name="lock" :size="15" />
        <span>退出登录</span>
      </button>

      <div class="safe-area-bottom"></div>
    </div>

    <!-- 未登录提示 -->
    <div class="content" v-else>
      <div class="empty-state">
        <span class="empty-icon"><AppIcon name="user" :size="30" /></span>
        <span class="empty-text">请先登录</span>
        <span class="empty-desc">登录后查看信用分、互助任务与个人内容</span>
        <div class="btn btn-primary" style="margin-top: 22px;" @click="goToLogin">
          立即登录
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import AppIcon from '../../components/AppIcon.vue'
import { useAuth } from '../../store/index'
import { userService } from '../../services/userService'
import { taskService } from '../../services/taskService'
import { navigateTo } from '../../utils/router'
import { showModal } from '../../utils/ui'

const { user, logout: authLogout, isLoggedIn, initAuth, updateUser } = useAuth()
const loading = ref(false)

const taskStats = ref({
  published: {
    all: 0,
    pending: 0,
    in_progress: 0,
    completed: 0
  },
  accepted: {
    all: 0,
    pending: 0,
    in_progress: 0,
    completed: 0
  }
})

const loadUserProfile = async () => {
  if (!isLoggedIn.value) return
  try {
    loading.value = true
    const profile = await userService.getProfile()
    updateUser(profile)
    await loadTaskStats()
  } catch {
    // 静默处理加载失败
  } finally {
    loading.value = false
  }
}

const loadTaskStats = async () => {
  try {
    const result = await taskService.getMyTasks()
    if (result.stats?.published && result.stats?.accepted) {
      taskStats.value = result.stats
      return
    }
    const myPublished = result.published || []
    const myAccepted = result.accepted || []

    const published = {
      all: myPublished.length,
      pending: myPublished.filter((t: any) => t.status === 'pending' || t.status === 'open').length,
      in_progress: myPublished.filter((t: any) => t.status === 'in_progress' || t.status === 'ongoing').length,
      completed: myPublished.filter((t: any) => t.status === 'completed').length
    }

    const accepted = {
      all: myAccepted.length,
      pending: myAccepted.filter((t: any) => t.status === 'pending' || t.status === 'open').length,
      in_progress: myAccepted.filter((t: any) => t.status === 'in_progress' || t.status === 'ongoing').length,
      completed: myAccepted.filter((t: any) => t.status === 'completed').length
    }

    taskStats.value = { published, accepted }
  } catch {
    // 静默处理加载失败
  }
}

const goToEditProfile = () => {
  navigateTo('/pages/profile/edit')
}

const goToPublishedTasks = () => {
  navigateTo('/pages/profile/my-tasks?type=published')
}

const goToAcceptedTasks = () => {
  navigateTo('/pages/profile/my-tasks?type=accepted')
}

const goToMyTasks = (status?: string) => {
  navigateTo('/pages/profile/my-tasks' + (status ? '?status=' + status : ''))
}

const goToMyPosts = () => {
  navigateTo('/pages/profile/my-posts')
}

const goToMyActivities = () => {
  navigateTo('/pages/profile/my-activities')
}

const goToMessages = () => {
  navigateTo('/pages/messages/index')
}

const goToPrivacy = () => {
  navigateTo('/pages/profile/privacy')
}

const goToAbout = () => {
  navigateTo('/pages/profile/about')
}

const goToLogin = () => {
  navigateTo('/pages/login/index')
}

const logout = () => {
  showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    success: (res: any) => {
      if (res.confirm) {
        authLogout()
      }
    }
  })
}

onMounted(() => {
  initAuth()
  if (isLoggedIn.value) {
    loadUserProfile()
  }
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background-color: var(--color-bg-primary);
}

/* ========== 头部：居中大头像 ========== */
.profile-header {
  padding: var(--spacing-lg);
  padding-bottom: 0;
}

.profile-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--spacing-xl) var(--spacing-lg) var(--spacing-lg);
}

.profile-avatar {
  width: 72px;
  height: 72px;
  border-radius: var(--radius-full);
  object-fit: cover;
  flex-shrink: 0;
  margin-bottom: var(--spacing-md);
}

.profile-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.profile-name {
  font-size: 18px;
  font-weight: 700;
  color: #111111;
}

.profile-name-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 4px;
}

.profile-edit-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--color-primary);
  background: var(--color-primary-soft);
  border: none;
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.profile-edit-btn:hover {
  background: rgba(255, 107, 53, 0.18);
}

.profile-edit-btn:active {
  transform: scale(0.95);
}

.profile-desc {
  font-size: 13px;
  color: #999999;
  margin-bottom: 4px;
}

.profile-location {
  font-size: 12px;
  color: #BBBBBB;
}

/* ========== 统计：三栏卡片 ========== */
.stats-row {
  display: flex;
  background: #FFFFFF;
  border-radius: 12px;
  padding: var(--spacing-lg) 0;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
  margin-bottom: var(--spacing-md);
}

.stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  padding: var(--spacing-sm);
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: #111111;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  color: #999999;
  font-weight: 400;
}

.stat-divider {
  width: 1px;
  height: 32px;
  background: #F0F0F0;
  align-self: center;
}

/* ========== 内容区域 ========== */
.content {
  padding: 0 var(--spacing-lg) var(--spacing-lg);
}

.menu-section {
  margin-bottom: 12px;
}

.menu-card {
  background: #FFFFFF;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
}

.menu-list-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px var(--spacing-lg);
  cursor: pointer;
  transition: background var(--transition-fast);
}

.menu-list-item:active {
  background: #F5F5F5;
}

.menu-list-divider {
  height: 1px;
  background: #F0F0F0;
  margin: 0 var(--spacing-lg);
}

.menu-list-left {
  display: flex;
  align-items: center;
  flex: 1;
}

.menu-list-text {
  font-size: 15px;
  color: #111111;
  font-weight: 400;
}

.menu-list-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.menu-list-count {
  font-size: 13px;
  font-weight: 500;
  min-width: 20px;
  text-align: right;
}

.menu-list-count.info {
  color: var(--color-info);
}

.menu-list-count.warning {
  color: var(--color-warning);
}

.menu-list-count.success {
  color: var(--color-success);
}

.menu-list-badge {
  font-size: 11px;
  background: var(--color-error);
  color: #FFFFFF;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 500;
}

.menu-list-arrow {
  font-size: 18px;
  color: #CCCCCC;
  line-height: 1;
}

/* ========== 退出登录 ========== */
.logout-btn {
  padding: 14px;
  margin-top: var(--spacing-xl);
  text-align: center;
  color: #EF4444;
  font-size: 15px;
  font-weight: 400;
  cursor: pointer;
  transition: opacity var(--transition-fast);
}

.logout-btn:active {
  opacity: 0.5;
}

/* ========== 空状态 ========== */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
}

.empty-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}

.btn {
  padding: 12px 32px;
  border-radius: 8px;
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: opacity var(--transition-fast);
  font-weight: 600;
  border: none;
  outline: none;
}

.btn-primary {
  background: var(--color-primary);
  color: #FFFFFF;
}

.btn-primary:active {
  opacity: 0.7;
}

/* ========== 安全区域 ========== */
.safe-area-bottom {
  height: calc(var(--spacing-xl) + env(safe-area-inset-bottom));
  background: transparent;
}

.avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,107,53,0.08);
  color: #FF6B35;
  font-size: 24px;
  font-weight: 700;
}

/* ---------- v4 暖纸 · 摩卡陶土：街区名片风格的「我的」 ---------- */
.page {
  min-height: 100vh;
  padding-bottom: calc(104px + env(safe-area-inset-bottom));
  color: #55341C;
  background:
    radial-gradient(900px 420px at 94% -6%, rgba(216, 155, 107, 0.16), transparent 62%),
    radial-gradient(760px 380px at 2% 2%, rgba(195, 154, 123, 0.08), transparent 58%),
    #F7F1E7;
}

.profile-header {
  max-width: 960px;
  margin: 0 auto;
  padding: 18px 20px 0;
  box-sizing: border-box;
}

.profile-hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: 28px 24px 18px;
  border-radius: 32px;
  color: #FFFDF8;
  background:
    radial-gradient(circle at 92% 4%, rgba(236, 197, 166, 0.36), transparent 38%),
    radial-gradient(circle at 2% 100%, rgba(216, 155, 107, 0.34), transparent 46%),
    linear-gradient(135deg, #2f211a 0%, #4e3325 54%, #8a5136 100%);
  box-shadow: 0 22px 48px rgba(103, 62, 32, 0.22);
}

.profile-hero::before {
  content: '';
  position: absolute;
  z-index: -1;
  width: 230px;
  height: 230px;
  right: -74px;
  top: -104px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 0 0 28px rgba(255, 255, 255, 0.035), 0 0 0 60px rgba(255, 255, 255, 0.025);
}

.profile-hero::after {
  content: '';
  position: absolute;
  z-index: -1;
  width: 120px;
  height: 120px;
  left: -52px;
  bottom: 46px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, rgba(255, 196, 140, 0.28), transparent 68%);
}

.profile-main {
  flex-direction: row;
  align-items: center;
  text-align: left;
  padding: 4px 4px 24px;
  cursor: pointer;
}

.profile-avatar {
  width: 76px;
  height: 76px;
  margin: 0 16px 0 0;
  border-radius: 50%;
  border: 3px solid rgba(255, 250, 240, 0.82);
  box-shadow: 0 10px 24px rgba(103, 62, 32, 0.3);
  background: #f5ead8;
}

.avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, #f8e2c8 0%, #e2aa80 100%);
  color: #6b3a24;
  font-size: 29px;
  font-weight: 800;
  cursor: pointer;
}

.profile-info {
  align-items: flex-start;
  text-align: left;
  min-width: 0;
  flex: 1;
}

.profile-name-row {
  justify-content: flex-start;
  gap: 8px;
  margin-bottom: 5px;
  max-width: 100%;
}

.profile-name {
  font-size: 23px;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.3;
  color: #FFFDF8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-edit-btn {
  padding: 5px 10px;
  gap: 4px;
  border-radius: 999px;
  color: #673E20;
  background: rgba(255, 250, 240, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.6);
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(103, 62, 32, 0.14);
}

.profile-edit-btn:hover {
  background: #ffffff;
  transform: translateY(-1px);
}

.profile-desc {
  margin-bottom: 8px;
  color: rgba(255, 244, 232, 0.82);
  font-size: 13px;
  line-height: 1.5;
  text-align: left;
}

.profile-location {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  color: #ffe1c6;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
}

.stats-row {
  position: relative;
  margin-bottom: 0;
  padding: 14px 6px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: none;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.stat-item {
  padding: 2px 4px;
  border-radius: 14px;
  transition: background 0.2s ease;
}

.stat-item:hover {
  background: rgba(255, 255, 255, 0.08);
}

.stat-value {
  margin-bottom: 2px;
  color: #FFFDF8;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}

.stat-label {
  color: rgba(255, 235, 218, 0.78);
  font-size: 12px;
  font-weight: 500;
}

.stat-divider {
  height: 28px;
  background: rgba(255, 255, 255, 0.16);
}

.content {
  max-width: 960px;
  margin: 0 auto;
  padding: 24px 20px 8px;
  box-sizing: border-box;
}

.menu-section {
  margin-bottom: 20px;
}

.menu-section-title {
  margin: 0 8px 10px;
  color: #A48670;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.menu-card {
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(237, 230, 218, 0.94);
  box-shadow: 0 10px 28px rgba(116, 72, 39, 0.06);
}

.menu-list-item {
  padding: 13px 16px;
  gap: 10px;
  transition: background 0.2s ease;
}

.menu-list-item:hover {
  background: rgba(255, 248, 238, 0.8);
}

.menu-list-item:active {
  background: #faf3e8;
}

.menu-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  margin-right: 12px;
  border-radius: 13px;
}

.menu-icon--green {
  background: #F9F3EF;
  color: #9B5B2D;
}

.menu-icon--amber {
  background: #FFF0E2;
  color: #b7813d;
}

.menu-icon--orange {
  background: #FFE7D6;
  color: #C9572A;
}

.menu-icon--rose {
  background: #FDECE8;
  color: #b25d60;
}

.menu-icon--blue {
  background: #F7F1EC;
  color: #9E795F;
}

.menu-icon--violet {
  background: #F4EBEC;
  color: #9D666E;
}

.menu-list-text {
  color: #533D2D;
  font-size: 15px;
  font-weight: 600;
}

.menu-list-right {
  gap: 6px;
}

.menu-list-count {
  min-width: 28px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  text-align: center;
  background: #F3F1EE;
  color: #9B5B2D;
}

.menu-list-count.info {
  background: #F9F3EF;
  color: #9B5B2D;
}

.menu-list-count.warning {
  background: #FFF0E2;
  color: #b87712;
}

.menu-list-count.success {
  background: #F9F3EF;
  color: #9B5B2D;
}

.menu-list-divider {
  height: 1px;
  margin: 0 16px 0 66px;
  background: #F1F0EE;
}

.menu-list-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #c0baae;
  transition: color 0.2s ease, transform 0.2s ease;
}

.menu-list-item:hover .menu-list-arrow {
  color: #9B5B2D;
  transform: translateX(2px);
}

.logout-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: 100%;
  margin-top: 10px;
  padding: 14px 16px;
  border-radius: 20px;
  color: #c15b52;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(198, 88, 88, 0.18);
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(116, 72, 39, 0.04);
  transition: background 0.2s ease, transform 0.2s ease;
}

.logout-btn:hover {
  background: #FFF0E2;
  transform: translateY(-1px);
}

.logout-btn:active {
  opacity: 1;
  transform: scale(0.985);
}

.safe-area-bottom {
  height: 0;
}

.empty-state {
  max-width: 460px;
  margin: 28px auto 0;
  padding: 40px 26px 36px;
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.84);
  border: 1px solid rgba(231, 222, 209, 0.9);
  box-shadow: 0 18px 44px rgba(116, 72, 39, 0.08);
  box-sizing: border-box;
}

.empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  margin-bottom: 16px;
  border-radius: 24px;
  color: #9B5B2D;
  background: #F9F3EF;
}

.empty-text {
  color: #55341C;
  font-size: 20px;
  font-weight: 800;
}

.empty-desc {
  margin-top: 6px;
  color: #A48670;
  font-size: 13px;
  text-align: center;
}

.btn {
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  padding: 12px 34px;
}

.btn-primary {
  background: linear-gradient(135deg, #673E20, #A66736);
  box-shadow: 0 10px 22px rgba(103, 62, 32, 0.24);
}

@media (max-width: 420px) {
  .profile-header {
    padding: 14px 14px 0;
  }

  .profile-hero {
    padding: 24px 18px 16px;
    border-radius: 28px;
  }

  .profile-main {
    padding-left: 2px;
    padding-right: 2px;
    padding-bottom: 20px;
  }

  .profile-avatar {
    width: 70px;
    height: 70px;
    margin-right: 14px;
  }

  .profile-name {
    font-size: 21px;
  }

  .content {
    padding: 20px 14px 8px;
  }
}
</style>

<style scoped src="../../styles/profile-v6.css"></style>
