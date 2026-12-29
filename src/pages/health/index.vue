<template>
  <div class="page">
    <div class="health-header">
      <NavBar title="健康打卡" />
    </div>

    <div class="content">
      <SkeletonLoader v-if="loading" type="card" :count="1" />

      <template v-else>
        <EmptyState v-if="!isLoggedIn" icon="activity" title="登录后可打卡" description="登录即可记录每日健康打卡" />

        <template v-else>
          <div class="stats-card">
            <div class="stats-heading">
              <span class="stats-eyebrow"><AppIcon name="activity" :size="14" /> 我的健康记录</span>
              <span class="stats-caption">每一次打卡，都是对生活的认真</span>
            </div>
            <div class="stats-body">
              <div class="stat-item">
                <span class="stat-value">{{ streak }}</span>
                <span class="stat-label">连续打卡天数</span>
              </div>
              <div class="stat-divider"></div>
              <div class="stat-item">
                <span class="stat-value">{{ totalDays }}</span>
                <span class="stat-label">累计打卡次数</span>
              </div>
            </div>
          </div>

          <div class="check-section">
            <div class="check-card">
              <div class="today-status" :class="{ checked: todayChecked }">
                <span class="status-dot"></span>
                <span v-if="!todayChecked">今日未打卡</span>
                <span v-else>今日已完成打卡</span>
              </div>
              <p class="check-tip">
                {{ todayChecked ? '今天的健康记录已收好，明天继续保持。' : '轻轻一点，记录今天的健康状态。' }}
              </p>

              <div class="check-action">
                <button
                  class="check-btn"
                  :class="{ checked: todayChecked }"
                  @click="submitCheckIn"
                  :disabled="todayChecked || submitting"
                >
                  <AppIcon :name="todayChecked ? 'check' : 'heart'" :size="26" />
                  <span>{{ submitting ? '打卡中...' : todayChecked ? '已打卡' : '立即打卡' }}</span>
                </button>
              </div>
              <p class="check-footnote">每天一次 · 记录日常健康状态</p>
            </div>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { navigateBack } from '../../utils/router'
import { toastSuccess, toastError } from '../../utils/toast'
import { healthService } from '../../services/healthService'
import type { HealthRecord } from '../../types/models'
import { useAuth } from '../../store'
import SkeletonLoader from '../../components/SkeletonLoader.vue'
import EmptyState from '../../components/EmptyState.vue'
import AppIcon from '../../components/AppIcon.vue'
import NavBar from '../../components/NavBar.vue'

const { isLoggedIn } = useAuth()

const statusBarHeight = ref(20)
const records = ref<HealthRecord[]>([])
const loading = ref(true)
const submitting = ref(false)

const today = ref('')
const todayChecked = ref(false)

const streak = computed(() => {
  let count = 0
  let checkDate = new Date()

  while (true) {
    const dateStr = formatDateKey(checkDate)
    const hasRecord = records.value.some(r => r.date === dateStr)
    if (hasRecord) {
      count++
      checkDate.setDate(checkDate.getDate() - 1)
    } else {
      break
    }
  }
  return count
})

const totalDays = computed(() => records.value.length)

function formatDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

async function loadRecords() {
  loading.value = true
  if (!isLoggedIn.value) {
    records.value = []
    checkTodayStatus()
    loading.value = false
    return
  }

  try {
    const res = await healthService.getRecords()
    records.value = (res && res.items) || []
  } catch (e: any) {
    records.value = []
  }
  checkTodayStatus()
  loading.value = false
}

function checkTodayStatus() {
  today.value = formatDateKey(new Date())
  todayChecked.value = records.value.some(r => r.date === today.value)
}

async function submitCheckIn() {
  if (todayChecked.value || submitting.value) return
  if (!isLoggedIn.value) {
    toastError('请先登录后再打卡')
    return
  }

  submitting.value = true
  try {
    const record = await healthService.addRecord({
      health_status: 'good'
    })
    records.value.unshift(record)
    checkTodayStatus()
    toastSuccess('打卡成功！')
  } catch (e: any) {
    // 错误提示已由 request.ts 处理
  } finally {
    submitting.value = false
  }
}

function goBack() {
  navigateBack()
}

onMounted(() => {
  statusBarHeight.value = 20
  loadRecords()
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background-color: var(--color-bg-primary);
}

.health-header {
  background: var(--color-primary-gradient);
  padding-top: env(safe-area-inset-top, 0px);
}

.health-header :deep(.navbar) {
  background: transparent !important;
  border-bottom: none !important;
}

.health-header :deep(.navbar-title-text) {
  color: #fff;
}

.content {
  padding: var(--spacing-xl) var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xl);
}

.stats-card {
  background: var(--color-primary-gradient);
  border-radius: var(--radius-xl);
  padding: var(--spacing-2xl);
  display: flex;
  align-items: center;
  justify-content: space-around;
  box-shadow: var(--shadow-lg);
  position: relative;
  overflow: hidden;
}

.stats-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.5), transparent);
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}

.stat-value {
  color: var(--color-text-white);
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: 1;
  margin-bottom: var(--spacing-sm);
}

.stat-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: var(--font-size-sm);
}

.stat-divider {
  width: 1px;
  height: 48px;
  background: rgba(255, 255, 255, 0.3);
}

.check-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-lg);
  margin-top: var(--spacing-xl);
}

.today-status {
  font-size: var(--font-size-md);
  color: var(--color-text-secondary);
  padding: var(--spacing-sm) var(--spacing-lg);
  background: var(--color-bg-secondary);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-sm);
}

.today-status.checked {
  color: var(--color-success);
  background: var(--color-success-soft);
}

.check-btn {
  width: 200px;
  height: 200px;
  border-radius: 50%;
  background: var(--color-primary-gradient);
  color: var(--color-text-white);
  border: none;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  box-shadow: var(--shadow-xl), 0 0 40px rgba(255, 107, 53, 0.3);
  transition: var(--transition-smooth);
  position: relative;
  overflow: hidden;
}

.check-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.25), transparent);
  transition: left var(--transition-slow);
}

.check-btn:hover::before {
  left: 100%;
}

.check-btn:active:not(:disabled) {
  transform: scale(0.95);
  box-shadow: var(--shadow-lg);
}

.check-btn.checked {
  background: linear-gradient(135deg, var(--color-success) 0%, #22c55e 100%);
  box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3);
  cursor: not-allowed;
}

/* ---------- v4 暖纸 · 摩卡陶土：把打卡做成一件有仪式感的小事 ---------- */
.page {
  min-height: 100vh;
  padding-bottom: calc(44px + env(safe-area-inset-bottom));
  color: #55341C;
  background:
    radial-gradient(900px 420px at 94% -6%, rgba(216, 155, 107, 0.16), transparent 62%),
    radial-gradient(760px 380px at 2% 2%, rgba(195, 154, 123, 0.08), transparent 58%),
    #F7F1E7;
}

.health-header {
  background: transparent;
  padding-top: 0;
}

.health-header :deep(.navbar) {
  background: rgba(250, 246, 239, 0.92) !important;
  border-bottom: 1px solid rgba(231, 222, 209, 0.72) !important;
}

.health-header :deep(.navbar-title-text) {
  color: #55341C;
}

.content {
  max-width: 940px;
  margin: 0 auto;
  padding: 22px 20px 0;
  gap: 18px;
  box-sizing: border-box;
}

.stats-card {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  gap: 24px;
  padding: 26px 24px 26px;
  border-radius: 32px;
  background:
    radial-gradient(circle at 92% 6%, rgba(236, 197, 166, 0.34), transparent 38%),
    radial-gradient(circle at 0% 100%, rgba(216, 155, 107, 0.28), transparent 46%),
    linear-gradient(135deg, #693E1F 0%, #9B5B2D 56%, #C17133 100%);
  box-shadow: 0 22px 46px rgba(103, 62, 32, 0.22);
}

.stats-card::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: -38px;
  right: -26px;
  left: auto;
  width: 176px;
  height: 176px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: none;
  box-shadow: 0 0 0 26px rgba(255, 255, 255, 0.04), 0 0 0 54px rgba(255, 255, 255, 0.025);
}

.stats-card::after {
  content: '';
  position: absolute;
  z-index: -1;
  left: 30%;
  bottom: -72px;
  width: 140px;
  height: 140px;
  border-radius: 50%;
  background: rgba(236, 196, 164, 0.12);
}

.stats-heading {
  display: flex;
  flex-direction: column;
  gap: 5px;
  text-align: left;
}

.stats-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #FFD8BC;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.stats-caption {
  color: rgba(250, 244, 240, 0.82);
  font-size: 13px;
  line-height: 1.5;
}

.stats-body {
  display: flex;
  align-items: center;
  justify-content: space-around;
}

.stat-item {
  align-items: center;
}

.stat-value {
  margin-bottom: 8px;
  color: #FFFDF8;
  font-size: 46px;
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.12);
}

.stat-label {
  color: rgba(248, 238, 230, 0.8);
  font-size: 13px;
  font-weight: 500;
}

.stat-divider {
  width: 1px;
  height: 54px;
  background: rgba(255, 255, 255, 0.18);
}

.check-section {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0;
  margin-top: 0;
}

.check-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 26px 22px 24px;
  border-radius: 32px;
  background: rgba(255, 252, 247, 0.90);
  border: 1px solid rgba(236, 227, 214, 0.94);
  box-shadow: 0 16px 40px rgba(116, 72, 39, 0.07);
  text-align: center;
  box-sizing: border-box;
}

.today-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 16px;
  border-radius: 999px;
  color: #9B5B2D;
  background: #FFF0E2;
  border: 1px solid rgba(155, 91, 45, 0.14);
  box-shadow: none;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.5;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #F38F59;
  box-shadow: 0 0 0 4px rgba(155, 91, 45, 0.12);
}

.today-status.checked {
  color: #9B5B2D;
  background: #F9F3EF;
  border-color: rgba(155, 91, 45, 0.16);
}

.today-status.checked .status-dot {
  background: #B46F38;
  box-shadow: 0 0 0 4px rgba(155, 91, 45, 0.12);
}

.check-tip {
  margin: 14px 0 24px;
  color: #4a3b31;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.6;
}

.check-action {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 8px 0 24px;
}

.check-action::before {
  content: '';
  position: absolute;
  width: 188px;
  height: 188px;
  border-radius: 50%;
  border: 1.5px dashed rgba(155, 91, 45, 0.3);
}

.check-btn {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 162px;
  height: 162px;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 26%, #FFC493 0%, #ED8654 46%, #C9572A 100%);
  color: #FFFDF8;
  font-family: inherit;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.04em;
  box-shadow: 0 18px 32px rgba(201, 87, 42, 0.32), inset 0 2px 0 rgba(255, 246, 232, 0.28);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
  overflow: visible;
}

.check-btn::before {
  display: none;
}

.check-btn::after {
  content: '';
  position: absolute;
  inset: 9px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.24);
  pointer-events: none;
}

.check-btn:hover:not(:disabled) {
  transform: translateY(-3px) scale(1.02);
  box-shadow: 0 22px 38px rgba(201, 87, 42, 0.36), inset 0 2px 0 rgba(255, 246, 232, 0.28);
}

.check-btn:active:not(:disabled) {
  transform: scale(0.96);
  box-shadow: 0 10px 22px rgba(201, 87, 42, 0.3);
}

.check-btn.checked {
  background: radial-gradient(circle at 32% 26%, #ECC4A4 0%, #CA7838 50%, #9B5B2D 100%);
  box-shadow: 0 16px 30px rgba(155, 91, 45, 0.22), inset 0 2px 0 rgba(255, 255, 255, 0.26);
  font-size: 19px;
  cursor: default;
}

.check-btn:disabled {
  opacity: 1;
}

.check-footnote {
  margin: 0;
  color: #A48670;
  font-size: 12px;
  letter-spacing: 0.02em;
}

@media (min-width: 900px) {
  .content {
    display: grid;
    grid-template-columns: 1.05fr 0.95fr;
    align-items: stretch;
    gap: 24px;
    padding-top: 30px;
  }

  .content > :only-child {
    grid-column: 1 / -1;
  }

  .check-card {
    height: 100%;
    justify-content: center;
    padding: 30px 26px 26px;
  }
}

@media (max-width: 420px) {
  .content {
    padding: 18px 14px 0;
  }

  .stats-card,
  .check-card {
    border-radius: 28px;
  }

  .stats-card {
    padding: 24px 20px;
  }
}
</style>

<style scoped src="../../styles/health-v6.css"></style>
