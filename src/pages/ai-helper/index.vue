<template>
  <div class="page">
    <!-- 顶部区域 -->
    <div class="header">
      <div class="header-content">
        <div class="header-main">
          <div class="header-icon-wrap">
            <AppIcon class="header-icon" name="handshake" :size="28" />
          </div>
          <div class="header-text">
            <span class="header-title">互助</span>
            <span class="header-subtitle">邻里互帮，传递温暖</span>
          </div>
        </div>
        <div class="header-stats">
          <div class="stat-item">
            <span class="stat-value">{{ openTaskCount }}</span>
            <span class="stat-label">待接单</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <span class="stat-value">{{ todayCount }}</span>
            <span class="stat-label">今日</span>
          </div>
        </div>
      </div>
    </div>

    <div class="content">
      <div class="content-inner">
        <!-- 任务广场 -->
        <div class="task-square">
          <!-- 任务分类筛选 -->
          <div class="category-bar">
            <div class="category-scroll">
              <div
                class="category-item"
                :class="{ active: selectedCategory === 'all' }"
                @click="selectCategory('all')"
              >
                <AppIcon class="category-icon" name="bookmark" :size="18" />
                <span class="category-name">全部</span>
              </div>
              <div
                v-for="cat in categories"
                :key="cat.value"
                class="category-item"
                :class="{ active: selectedCategory === cat.value }"
                @click="selectCategory(cat.value)"
              >
                <AppIcon class="category-icon" :name="cat.icon" :size="18" />
                <span class="category-name">{{ cat.label }}</span>
              </div>
            </div>
          </div>

          <!-- 状态筛选 -->
          <div class="status-filter-bar">
            <div class="status-filters">
              <div
                class="status-filter-btn"
                :class="{ active: statusFilter === 'pending' }"
                @click="setStatusFilter('pending')"
              >
                <span class="status-dot open-dot"></span>
                待接单
                <span class="status-count" v-if="getCategoryOpenCount(selectedCategory) > 0">
                  {{ getCategoryOpenCount(selectedCategory) }}
                </span>
              </div>
              <div
                class="status-filter-btn"
                :class="{ active: statusFilter === 'all' }"
                @click="setStatusFilter('all')"
              >
                全部任务
              </div>
            </div>
            <div class="filter-hint" v-if="statusFilter === 'pending'">
              只显示可接的任务
            </div>
          </div>

          <!-- 加载状态 -->
          <SkeletonLoader v-if="loading" type="card" :count="3" />

          <!-- 错误状态 -->
          <ErrorBoundary
            v-else-if="error"
            :message="error"
            @retry="refreshTasks"
          />

          <!-- 任务列表 -->
          <div class="task-list" v-else-if="displayTasks.length > 0">
            <div
              class="task-card"
              v-for="task in displayTasks"
              :key="task.id"
              :class="{ 'status-open': task.status === 'pending' }"
              @click="goToTaskDetail(task)"
            >
              <div class="task-card-row">
                <!-- 左侧类型图标 -->
                <div class="task-type-icon" :class="'type-icon-' + task.type">
                  <AppIcon :name="getTypeIcon(task.type)" :size="22" />
                </div>

                <!-- 中间文字信息 -->
                <div class="task-card-body">
                  <div class="task-card-top">
                    <span class="task-card-title">{{ task.title }}</span>
                    <span class="task-type-tag" :class="'type-' + task.type">{{ getTypeName(task.type) }}</span>
                  </div>
                  <div class="task-card-meta">
                    <span class="task-meta-item" v-if="task.location">
                      <AppIcon name="map-pin" :size="12" />
                      {{ task.location }}
                    </span>
                    <span class="task-meta-divider" v-if="task.location && task.reward">·</span>
                    <span class="task-meta-item task-reward" v-if="task.reward">
                      ¥{{ task.reward }}
                    </span>
                    <span class="task-meta-divider" v-if="task.reward">·</span>
                    <span class="task-meta-item task-status-badge" :class="'status-' + task.status">
                      {{ getStatusName(task.status) }}
                    </span>
                  </div>
                </div>

                <!-- 右侧响应按钮（待接单） -->
                <div class="task-card-action" v-if="task.status === 'pending'" @click.stop="respondToTask(task, $event)">
                  <div class="respond-compact-btn">接单</div>
                </div>
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <EmptyState v-else icon="search" :title="'暂无' + getCategoryName(selectedCategory) + '任务'" description="试试其他分类或切换到全部任务" />

          <div class="safe-area-bottom"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { navigateTo } from '../../utils/router'
import { toastSuccess, toastInfo } from '../../utils/toast'
import { showModal } from '../../utils/ui'
import { taskService } from '../../services/taskService'
import { useTasks } from '../../composables/useTasks'
import type { Task } from '../../types/models'
import SkeletonLoader from '../../components/SkeletonLoader.vue'
import EmptyState from '../../components/EmptyState.vue'
import ErrorBoundary from '../../components/ErrorBoundary.vue'
import AppIcon from '../../components/AppIcon.vue'
import {
  getTaskStatusLabel,
  normalizeTaskStatus
} from '../../constants/status'

const selectedCategory = ref<string>('all')
const statusFilter = ref<string>('pending')

const { tasks: apiTasks, loading, error, refreshTasks } = useTasks()

/**
 * 归一化任务状态到标准 key（pending / pending_confirm / in_progress / completed / cancelled）。
 * 统一委托给 constants/status.ts，消除此前 open/pending 命名不一致的问题。
 * 注意：DB 的 pending 表示「待接单」，归一到标准 key pending。
 */
function normalizeStatus(status: string): string {
  return normalizeTaskStatus(status)
}

const categories = [
  { value: 'delivery', label: '快递取送', icon: 'bookmark' },
  { value: 'shopping', label: '代购', icon: 'activity' },
  { value: 'help', label: '帮忙', icon: 'handshake' },
  { value: 'companionship', label: '陪护', icon: 'users' },
  { value: 'pet', label: '宠物', icon: 'gift' },
  { value: 'child', label: '儿童', icon: 'user' },
  { value: 'other', label: '其他', icon: 'edit' }
]

function mapTaskToDisplay(t: Task) {
  return {
    id: t.id,
    type: t.category || 'other',
    title: t.title || '任务详情',
    description: t.description || '',
    reward: Number(t.reward) || 0,
    distance: (t as any).distance || 0,
    responses: (t as any).responses || 0,
    creatorName: t.creator?.nickname || '邻居',
    creatorAvatar: t.creator?.avatar || '',
    createTime: t.created_at || Date.now(),
    status: normalizeStatus(t.status),
    creatorRating: t.creator?.credit_score || 4.8,
    creatorTasks: (t as any).completed_count || 0,
    location: t.location || ''
  }
}

const displayTasks = computed(() => {
  const mapped = apiTasks.value.map(mapTaskToDisplay)
  let result = [...mapped]

  if (selectedCategory.value !== 'all') {
    result = result.filter(t => t.type === selectedCategory.value)
  }

  if (statusFilter.value !== 'all') {
    result = result.filter(t => t.status === statusFilter.value)
  }

  result.sort((a, b) => {
    const timeA = new Date(a.createTime).getTime() || 0
    const timeB = new Date(b.createTime).getTime() || 0
    return timeB - timeA
  })

  return result
})

const openTaskCount = computed(() => {
  return displayTasks.value.filter(t => t.status === 'pending').length
})

const todayCount = computed(() => {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const startMs = startOfDay.getTime()
  return displayTasks.value.filter(t => {
    const raw = Number(t.createTime) || 0
    const ms = raw > 1e12 ? raw : raw * 1000
    return ms >= startMs
  }).length
})

const getCategoryName = (category: string) => {
  const map: Record<string, string> = {
    all: '',
    delivery: '取快递',
    shopping: '买菜',
    pet: '遛狗',
    child: '接孩子',
    help: '邻里帮忙',
    companionship: '陪伴',
    other: '其他'
  }
  return map[category] || ''
}

const getCategoryOpenCount = (category: string) => {
  if (category === 'all') {
    return openTaskCount.value
  }
  return displayTasks.value.filter(t =>
    t.type === category && t.status === 'pending'
  ).length
}

const selectCategory = (category: string) => {
  selectedCategory.value = category
}

const setStatusFilter = (status: string) => {
  statusFilter.value = status
}

const goToTaskDetail = (task: any) => {
  navigateTo(`/pages/ai-helper/detail?id=${task.id}`)
}

const respondToTask = async (task: any, event: Event) => {
  event.stopPropagation()
  showModal({
    title: '确认接单',
    content: '确认接单？\n接单后将与发布者建立联系',
    confirmText: '确认接单',
    cancelText: '再想想',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await taskService.acceptTask(task.id)
        toastSuccess('接单成功')
        await refreshTasks()
      } catch (e: any) {
        const msg = e?.message || '接单失败，请稍后重试'
        toastInfo(msg)
      }
    }
  })
}

const getTypeName = (type: string) => {
  const map: Record<string, string> = {
    delivery: '快递取送',
    shopping: '代购',
    help: '帮忙',
    companionship: '陪护',
    pet: '宠物',
    child: '儿童',
    other: '其他'
  }
  return map[type] || type
}

const getTypeIcon = (type: string) => {
  const map: Record<string, string> = {
    delivery: 'bookmark',
    shopping: 'activity',
    help: 'handshake',
    companionship: 'users',
    pet: 'gift',
    child: 'user',
    other: 'edit'
  }
  return map[type] || 'bookmark'
}

const getStatusName = (status: string): string => getTaskStatusLabel(status)

onMounted(async () => {
  await refreshTasks()
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background-color: var(--color-bg-primary);
  width: 100%;
}

.header {
  background: var(--theme-help-gradient);
  padding: var(--spacing-lg);
  padding-bottom: var(--spacing-2xl);
  padding-top: calc(20px + var(--spacing-lg));
  width: 100%;
  min-height: 120px;
  box-sizing: border-box;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  max-width: 100%;
}

.header-main {
  display: flex;
  align-items: center;
}

.header-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: var(--radius-lg);
  margin-right: var(--spacing-md);
  backdrop-filter: blur(10px);
}

.header-icon {
  font-size: 28px;
}

.header-text {
  display: flex;
  flex-direction: column;
}

.header-title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-white);
  margin-bottom: 2px;
}

.header-subtitle {
  font-size: var(--font-size-sm);
  color: rgba(255,255,255,0.85);
}

.header-stats {
  display: flex;
  align-items: center;
  background: rgba(255,255,255,0.15);
  border-radius: var(--radius-lg);
  padding: var(--spacing-sm) var(--spacing-md);
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 var(--spacing-sm);
}

.stat-value {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-white);
}

.stat-label {
  font-size: var(--font-size-xs);
  color: rgba(255,255,255,0.8);
}

.stat-divider {
  width: 1px;
  height: 24px;
  background: rgba(255,255,255,0.3);
}

.content {
  min-height: calc(100vh - 100px);
  overflow-y: auto;
  margin-top: -20px;
  border-radius: var(--radius-2xl) var(--radius-2xl) 0 0;
  background: var(--color-bg-primary);
  position: relative;
  z-index: 1;
  width: 100%;
}

.content-inner {
  width: 100%;
  max-width: 100%;
  padding: 0;
}

/* 任务广场 */
.task-square {
  padding: var(--spacing-lg);
  padding-top: var(--spacing-xl);
}

/* 分类标签栏 */
.category-bar {
  margin-bottom: var(--spacing-lg);
}

.category-scroll {
  display: flex;
  gap: var(--spacing-sm);
  overflow-x: auto;
  padding: var(--spacing-sm) 0;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.category-scroll::-webkit-scrollbar {
  display: none;
}

.category-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: var(--radius-full);
  background: var(--color-bg-secondary);
  border: 2px solid transparent;
  cursor: pointer;
  transition: all var(--transition-smooth);
  white-space: nowrap;
  flex-shrink: 0;
  box-shadow: var(--shadow-sm);
}

.category-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-hover);
}

.category-item.active {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.category-icon {
  font-size: 18px;
}

.category-name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

/* 状态筛选栏 */
.status-filter-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-lg);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-secondary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.status-filters {
  display: flex;
  gap: var(--spacing-sm);
}

.status-filter-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-sm);
  background: var(--color-bg-tertiary);
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.status-filter-btn.active {
  background: var(--color-info-soft);
  color: var(--color-info);
  font-weight: var(--font-weight-medium);
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.open-dot {
  background: var(--color-info);
}

.status-count {
  background: var(--color-info);
  color: var(--color-text-white);
  font-size: var(--font-size-xs);
  padding: 2px 6px;
  border-radius: var(--radius-full);
  min-width: 18px;
  text-align: center;
}

.filter-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (min-width: 768px) {
  .task-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
}

@media (min-width: 1024px) {
  .task-list {
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
  }
}

@media (min-width: 1400px) {
  .task-list {
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
  }
}

/* 任务卡片 - 紧凑版 */
.task-card {
  background: var(--color-bg-secondary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
  border: 1px solid var(--color-border-light);
  overflow: hidden;
}

.task-card:active {
  transform: scale(0.99);
}

.task-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}

.task-card.status-open {
  border-color: var(--color-primary-soft);
}

.task-card-row {
  display: flex;
  align-items: center;
  padding: var(--spacing-lg);
  gap: var(--spacing-md);
  min-height: 60px;
}

/* 左侧类型图标 */
.task-type-icon {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.type-icon-delivery { background: var(--color-info-soft); color: var(--color-info); }
.type-icon-shopping { background: var(--color-warning-soft); color: var(--color-warning); }
.type-icon-pet { background: var(--color-primary-soft); color: var(--color-primary); }
.type-icon-child { background: var(--color-error-soft); color: var(--color-error); }
.type-icon-other { background: var(--color-bg-tertiary); color: var(--color-text-tertiary); }

/* 中间文字 */
.task-card-body {
  flex: 1;
  min-width: 0;
}

.task-card-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.task-card-title {
  font-size: 14px;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-type-tag {
  font-size: 11px;
  padding: 1px 8px;
  border-radius: var(--radius-full);
  font-weight: var(--font-weight-medium);
  flex-shrink: 0;
  white-space: nowrap;
}

.type-delivery { background: var(--color-info-soft); color: var(--color-info); }
.type-shopping { background: var(--color-warning-soft); color: var(--color-warning); }
.type-pet { background: var(--color-primary-soft); color: var(--color-primary); }
.type-child { background: var(--color-error-soft); color: var(--color-error); }
.type-other { background: var(--color-bg-tertiary); color: var(--color-text-tertiary); }

.task-card-meta {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--color-text-tertiary);
  flex-wrap: wrap;
}

.task-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.task-meta-divider {
  color: var(--color-border-light);
}

.task-reward {
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
}

.task-status-badge {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: var(--radius-full);
}

.status-pending { background: var(--color-info-soft); color: var(--color-info); }
.status-in_progress { background: var(--color-warning-soft); color: var(--color-warning); }
.status-completed { background: var(--color-success-soft); color: var(--color-success); }
.status-pending_confirm { background: var(--color-primary-soft); color: var(--color-primary); }
.status-cancelled { background: var(--color-bg-tertiary); color: var(--color-text-muted); }

/* 右侧接单按钮 */
.task-card-action {
  flex-shrink: 0;
}

.respond-compact-btn {
  padding: 6px 14px;
  background: var(--theme-help-gradient);
  color: var(--color-text-white);
  border-radius: 12px;
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  transition: all var(--transition-fast);
  box-shadow: var(--shadow-sm);
  white-space: nowrap;
}

.respond-compact-btn:active {
  transform: scale(0.95);
  box-shadow: none;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-bottom: 4px;
}

.empty-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  opacity: 0.7;
}

.safe-area-bottom {
  height: calc(var(--spacing-xl) + env(safe-area-inset-bottom));
  background: transparent;
}

/* 平板：和首页Feed一致的宽度约束（2列居中） */
@media (min-width: 768px) and (max-width: 1199px) {
  .task-square {
    max-width: 700px;
    margin: 0 auto;
    padding-left: 0;
    padding-right: 0;
  }
}

/* 桌面：3列居中 */
@media (min-width: 1200px) {
  .task-square {
    max-width: 1200px;
    margin: 0 auto;
    padding: 26px 24px 0;
  }
}

/* ---------- v4 暖纸 · 摩卡陶土：邻里互助站 ---------- */
.page {
  min-height: 100vh;
  padding-bottom: calc(104px + env(safe-area-inset-bottom));
  color: #55341C;
  background:
    radial-gradient(900px 420px at 94% -6%, rgba(216, 155, 107, 0.16), transparent 62%),
    radial-gradient(760px 380px at 2% 2%, rgba(195, 154, 123, 0.08), transparent 58%),
    #F7F3EC;
}

.header {
  min-height: 0;
  padding: 18px 20px 0;
  background: transparent;
  box-sizing: border-box;
}

.header-content {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  gap: 16px;
  max-width: 1160px;
  margin: 0 auto;
  padding: 24px 22px;
  border-radius: 30px;
  background:
    radial-gradient(circle at 92% 4%, rgba(236, 197, 166, 0.34), transparent 38%),
    radial-gradient(circle at 0% 100%, rgba(216, 155, 107, 0.28), transparent 46%),
    linear-gradient(135deg, #693E1F 0%, #9B5B2D 56%, #C17133 100%);
  box-shadow: 0 20px 44px rgba(103, 62, 32, 0.2);
  box-sizing: border-box;
}

.header-content::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: -56px;
  right: -38px;
  width: 170px;
  height: 170px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 0 0 26px rgba(255, 255, 255, 0.04), 0 0 0 52px rgba(255, 255, 255, 0.025);
}

.header-main {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.header-icon-wrap {
  width: 54px;
  height: 54px;
  margin-right: 14px;
  border-radius: 18px;
  color: #FFD8BC;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.header-title {
  margin-bottom: 3px;
  color: #FFFDF8;
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.25;
}

.header-subtitle {
  color: rgba(250, 244, 240, 0.82);
  font-size: 13px;
  line-height: 1.5;
}

.header-stats {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  padding: 11px 6px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.header-stats .stat-item {
  min-width: 50px;
  padding: 0 12px;
}

.header-stats .stat-value {
  color: #FFFDF8;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}

.header-stats .stat-label {
  color: rgba(248, 238, 230, 0.76);
  font-size: 12px;
  font-weight: 500;
}

.header-stats .stat-divider {
  height: 30px;
  background: rgba(255, 255, 255, 0.16);
}

.content {
  min-height: 0;
  margin-top: 0;
  border-radius: 0;
  background: transparent;
  overflow: visible;
}

.task-square {
  padding: 18px 20px 0;
}

.category-bar {
  margin-bottom: 12px;
}

.category-scroll {
  gap: 8px;
  padding: 2px 0 4px;
}

.category-item {
  gap: 6px;
  padding: 9px 16px;
  border-radius: 999px;
  color: #62554a;
  background: rgba(255, 252, 247, 0.82);
  border: 1px solid rgba(231, 222, 209, 0.9);
  box-shadow: 0 3px 10px rgba(116, 72, 39, 0.04);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease, background 0.2s ease;
}

.category-item:hover {
  transform: translateY(-1px);
  border-color: rgba(155, 91, 45, 0.24);
  box-shadow: 0 6px 14px rgba(116, 72, 39, 0.07);
}

.category-item.active {
  color: #FFFDF8;
  background: linear-gradient(135deg, #673E20 0%, #A66736 100%);
  border-color: transparent;
  box-shadow: 0 8px 18px rgba(103, 62, 32, 0.22);
}

.category-name {
  font-size: 13.5px;
  font-weight: 600;
}

.status-filter-bar {
  justify-content: flex-start;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
  padding: 0;
  background: transparent;
  box-shadow: none;
}

.status-filters {
  gap: 4px;
  padding: 5px;
  border-radius: 999px;
  background: rgba(250, 245, 236, 0.82);
  border: 1px solid rgba(231, 222, 209, 0.9);
  box-shadow: 0 6px 18px rgba(116, 72, 39, 0.05);
}

.status-filter-btn {
  gap: 6px;
  padding: 8px 16px;
  color: #A48670;
  background: transparent;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  transition: color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

.status-filter-btn.active {
  color: #FFFDF8;
  background: linear-gradient(135deg, #673E20 0%, #A66736 100%);
  box-shadow: 0 6px 14px rgba(103, 62, 32, 0.2);
  font-weight: 700;
}

.open-dot {
  width: 6px;
  height: 6px;
  background: #F38F59;
  box-shadow: 0 0 0 3px rgba(217, 138, 98, 0.2);
}

.status-count {
  min-width: 19px;
  padding: 1px 6px;
  color: #4b2312;
  background: #f1bd9e;
  font-size: 11px;
  font-weight: 700;
}

.filter-hint {
  color: #A48670;
  font-size: 12px;
}

.task-list {
  gap: 14px;
}

.task-card {
  border-radius: 22px;
  background: rgba(255, 252, 247, 0.92);
  border: 1px solid rgba(236, 227, 214, 0.94);
  box-shadow: 0 8px 24px rgba(116, 72, 39, 0.055);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.task-card:hover {
  transform: translateY(-3px);
  border-color: rgba(155, 91, 45, 0.24);
  box-shadow: 0 16px 34px rgba(116, 72, 39, 0.10);
}

.task-card:active {
  transform: scale(0.99);
}

.task-card.status-open {
  border-color: rgba(236, 227, 214, 0.94);
}

.task-card-row {
  gap: 13px;
  padding: 18px;
  min-height: 78px;
}

.task-type-icon {
  width: 46px;
  height: 46px;
  border-radius: 16px;
}

.type-icon-delivery {
  background: #F7F1EC;
  color: #A37E64;
}

.type-icon-shopping {
  background: #FFF0E2;
  color: #b7813d;
}

.type-icon-pet {
  background: #F9F3EF;
  color: #9B5B2D;
}

.type-icon-child {
  background: #FDECE8;
  color: #b25d60;
}

.type-icon-other {
  background: #F4F1EB;
  color: #A48670;
}

.task-card-top {
  gap: 6px;
  margin-bottom: 6px;
}

.task-card-title {
  font-size: 15px;
  font-weight: 700;
  color: #55341C;
}

.task-type-tag {
  padding: 3px 9px;
  font-size: 11px;
  font-weight: 700;
  border-radius: 999px;
}

.type-delivery {
  background: #F7F1EC;
  color: #A37E64;
}

.type-shopping {
  background: #FFF0E2;
  color: #a8712d;
}

.type-pet {
  background: #F9F3EF;
  color: #9B5B2D;
}

.type-child {
  background: #FDECE8;
  color: #b25d60;
}

.type-other {
  background: #F4F1EB;
  color: #A48670;
}

.task-card-meta {
  gap: 5px;
  font-size: 12px;
  color: #A48670;
}

.task-meta-item {
  gap: 3px;
}

.task-reward {
  color: #9B5B2D;
  font-size: 13px;
  font-weight: 800;
}

.task-status-badge {
  padding: 3px 9px;
  font-size: 11px;
  font-weight: 700;
  border-radius: 999px;
}

.status-pending {
  background: #F9F3EF;
  color: #9B5B2D;
}

.status-in_progress {
  background: #FFF0E2;
  color: #a8712d;
}

.status-completed {
  background: #F9F3EF;
  color: #9B5B2D;
}

.status-pending_confirm {
  background: #F9F3EF;
  color: #9B5B2D;
}

.status-cancelled {
  background: #F4F1EB;
  color: #A48670;
}

.respond-compact-btn {
  padding: 9px 18px;
  border-radius: 999px;
  color: #FFFDF8;
  background: linear-gradient(135deg, #D15E30 0%, #F29A67 100%);
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 8px 16px rgba(155, 91, 45, 0.26);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.respond-compact-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 20px rgba(155, 91, 45, 0.32);
}

.respond-compact-btn:active {
  transform: scale(0.95);
  box-shadow: 0 4px 10px rgba(155, 91, 45, 0.24);
}

.safe-area-bottom {
  height: calc(24px + env(safe-area-inset-bottom));
}

@media (min-width: 768px) {
  .task-square {
    max-width: 1180px;
    margin: 0 auto;
    padding: 22px 20px 0;
  }
}

@media (min-width: 1200px) {
  .task-square {
    max-width: 1200px;
    padding: 26px 24px 0;
  }
}

@media (max-width: 560px) {
  .page {
    padding-bottom: calc(104px + env(safe-area-inset-bottom));
  }

  .header {
    padding: 14px 14px 0;
  }

  .header-content {
    flex-wrap: wrap;
    row-gap: 16px;
    padding: 22px 20px 18px;
    border-radius: 28px;
  }

  .header-stats {
    width: 100%;
    justify-content: space-around;
    box-sizing: border-box;
    padding: 10px 6px;
  }

  .header-stats .stat-item {
    flex-direction: row;
    align-items: baseline;
    gap: 6px;
    min-width: 0;
    flex: 1;
    justify-content: center;
  }

  .header-stats .stat-value {
    font-size: 21px;
  }

  .task-square {
    padding: 16px 14px 0;
  }
}

/* 桌面端自适应卡片宽度：避免 4 列挤压导致任务标题只剩 3 个字 */
@media (min-width: 768px) {
  .task-list {
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 14px;
  }

  .task-card-row {
    padding: 20px;
    gap: 14px;
  }
}
</style>

<style scoped src="../../styles/aihelper-v6.css"></style>
