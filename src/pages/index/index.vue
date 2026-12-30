<template>
  <div
    ref="pageEl"
    class="page"
    @touchstart="onPullTouchStart"
    @touchend="onPullTouchEnd"
    @touchcancel="onPullTouchCancel"
  >
    <Transition name="pull-refresh">
      <div
        v-if="pullPhase !== 'idle'"
        class="pull-refresh-indicator"
        :class="`is-${pullPhase}`"
        :style="{ transform: `translate3d(-50%, ${pullIndicatorOffset}px, 0)` }"
        role="status"
        aria-live="polite"
      >
        <span class="pull-refresh-icon">
          <AppIcon v-if="pullPhase === 'success'" name="check" :size="15" />
          <span v-else-if="pullPhase === 'refreshing'" class="pull-refresh-spinner" aria-hidden="true"></span>
          <AppIcon v-else name="chevron-down" :size="15" />
        </span>
        <span class="pull-refresh-text">{{ pullRefreshLabel }}</span>
      </div>
    </Transition>

    <header class="home-header">
      <NavBar :showBack="false">
        <div class="status-content">
          <div class="header-row">
            <div class="header-lead">
              <p class="header-kicker">
                <span class="kicker-mark"><AppIcon name="community" :size="13" /></span>
                <span class="kicker-name">邻里社区</span>
                <span class="kicker-dot">·</span>
                <span class="kicker-date">{{ headerDate }}</span>
              </p>
              <h1 class="header-title">{{ greeting }}，{{ displayName }}<span class="title-accent">。</span></h1>
              <p class="header-subtitle">楼下有人需要搭把手，也有新鲜事等你来听。</p>
            </div>

            <div class="header-tools">
              <div class="search-bar" role="button" tabindex="0" aria-label="搜索邻里动态、活动与互助" @click="goToSearch" @keydown.enter="goToSearch">
                <AppIcon class="search-icon" name="search" :size="18" />
                <span class="search-placeholder">
                  <span class="search-placeholder-desktop">搜索邻里动态、活动与互助…</span>
                  <span class="search-placeholder-mobile">搜动态、活动或互助…</span>
                </span>
                <span class="search-action">搜索</span>
              </div>

              <button type="button" class="location-pill" :class="{ 'is-locating': locating }" :title="locating ? '正在获取位置' : locationResult?.provider === 'network' ? '基于网络的所在城市，点击可重试精确定位' : '重新定位当前位置'" @click="retryLocation">
                <span class="location-icon"><AppIcon :name="locating ? 'activity' : 'map-pin'" :size="18" /></span>
                <span class="location-copy">
                  <small>{{ locating ? '正在获取位置' : locationResult?.provider === 'network' ? '所在城市' : '当前位置' }}</small>
                  <strong class="location-text">{{ locating ? '定位中…' : cityDistrict }}</strong>
                </span>
                <AppIcon class="location-arrow" :name="locating ? 'activity' : 'target'" :size="14" />
              </button>
            </div>
          </div>
        </div>
      </NavBar>
    </header>

    <main class="content" :style="contentPullStyle">
      <div class="page-wrapper">
        <section class="home-overview" aria-label="社区精选">
          <div class="banner-section">
            <div class="banner-swiper" @touchstart="onBannerTouchStart" @touchmove="onBannerTouchMove" @touchend="onBannerTouchEnd">
              <div
                class="banner-item"
                v-for="(banner, index) in banners"
                :key="index"
                :class="{ active: currentBanner === index }"
                :style="{ background: banner.bgColor, transform: getBannerTransform(index) }"
              >
                <span class="banner-orb banner-orb--one"></span>
                <span class="banner-orb banner-orb--two"></span>
                <div class="banner-content">
                  <span class="banner-eyebrow">{{ banner.eyebrow }}</span>
                  <span class="banner-title">{{ banner.title }}</span>
                  <span class="banner-desc">{{ banner.desc }}</span>
                  <span class="banner-cta">{{ banner.cta }} <AppIcon name="arrow-right" :size="14" /></span>
                </div>
                <div class="banner-deco">
                  <span class="banner-icon-card">
                    <AppIcon :name="banner.icon" :size="52" color="currentColor" />
                  </span>
                </div>
              </div>
              <div class="banner-dots">
                <button
                  v-for="(banner, index) in banners"
                  :key="index"
                  type="button"
                  class="banner-dot"
                  :class="{ active: currentBanner === index }"
                  :aria-label="`切换到 ${banner.title}`"
                  @click.stop="goToBanner(index)"
                ></button>
              </div>
              <div class="banner-count">
                <strong>{{ String(currentBanner + 1).padStart(2, '0') }}</strong>
                <span>/ {{ String(banners.length).padStart(2, '0') }}</span>
              </div>
            </div>
          </div>

          <div class="quick-actions">
            <div
              class="quick-card"
              v-for="action in quickActions"
              :key="action.id"
              :class="'quick-' + action.id"
              role="button"
              tabindex="0"
              @click="handleQuickAction(action)"
              @keydown.enter="handleQuickAction(action)"
            >
              <div class="quick-card-inner">
                <span class="quick-icon-wrap">
                  <AppIcon class="quick-icon" :name="action.icon" :size="22" />
                </span>
                <span class="quick-copy">
                  <span class="quick-name">{{ action.name }}</span>
                  <span class="quick-hint">{{ action.hint }}</span>
                </span>
                <span class="quick-card-tail">
                  <span
                    v-if="action.id === 'health'"
                    class="quick-badge"
                    :class="{ done: healthBadge === '已打卡' }"
                  >{{ healthBadge }}</span>
                  <span class="quick-arrow"><AppIcon name="chevron-right" :size="16" /></span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section class="feed-heading">
          <div class="feed-heading-copy">
            <div class="feed-heading-main">
              <span class="feed-kicker">邻里来信 · 今日街坊</span>
              <h2 class="feed-title">邻里广场</h2>
            </div>
            <p class="feed-subtitle">左邻右舍的新鲜事，也分享你的此刻</p>
          </div>
          <div class="feed-filter-bar" role="tablist" aria-label="动态筛选">
            <button
              v-for="tab in feedTabs"
              :key="tab.key"
              type="button"
              class="feed-filter-btn"
              :class="{ active: feedFilter === tab.key }"
              role="tab"
              :aria-selected="feedFilter === tab.key"
              @click="feedFilter = tab.key"
            >
              <AppIcon class="filter-icon" :name="tab.icon" :size="15" />
              <span>{{ tab.label }}</span>
              <span class="filter-count">{{ tab.count }}</span>
            </button>
          </div>
        </section>

        <!-- 统一 feed 列表 -->
        <div class="section">
          <SkeletonLoader v-if="loading && unifiedFeed.length === 0" type="list" :count="3" />

          <ErrorBoundary v-else-if="error && unifiedFeed.length === 0" :message="error" @retry="handleRefresh" />

          <EmptyState v-else-if="!loading && unifiedFeed.length === 0" v-bind="feedEmptyState" />

          <div v-else class="feed-list">
            <template v-for="(item, index) in unifiedFeed" :key="item.id + '-' + item._type">
              <!-- 正在进行的活动 -->
              <div
                v-if="item._type === 'activity'"
                class="feed-card coolapk-activity-card animate-fadeIn"
                :style="{ animationDelay: (index * 0.05) + 's' }"
                role="button"
                tabindex="0"
                @click="goToActivityDetail(item._raw.id)"
                @keydown.enter="goToActivityDetail(item._raw.id)"
              >
                <div class="activity-feed-deco" :style="{ background: getActivityGradient(item._raw.category) }"></div>
                <div class="activity-feed-row">
                  <div class="activity-feed-icon" :style="{ background: getActivityCoverBg(item._raw.category) }">
                    <AppIcon :name="getActivityIcon(item._raw.category)" :size="24" :color="getActivityIconColor(item._raw.category)" />
                  </div>
                  <div class="activity-feed-body">
                    <div class="activity-feed-top">
                      <span class="feed-type-badge type-activity">正在进行</span>
                      <span class="activity-feed-title">{{ item.title }}</span>
                    </div>
                    <div class="activity-feed-meta">
                      <span class="activity-meta-item"><AppIcon name="clock" :size="13" />{{ formatShortTime(item._raw.start_time) }}</span>
                      <span class="activity-meta-item"><AppIcon name="users" :size="13" />{{ item._raw.current_participants }} 人关注</span>
                      <span v-if="item._raw.location" class="activity-meta-item"><AppIcon name="map-pin" :size="13" />{{ item._raw.location }}</span>
                    </div>
                  </div>
                  <span class="activity-feed-cta">查看活动 <AppIcon name="arrow-right" :size="15" /></span>
                </div>
              </div>

              <!-- 邻里动态 -->
              <article
                v-else
                class="feed-card coolapk-post-card animate-fadeIn"
                :class="{ 'no-image': !item._raw.images || item._raw.images.length === 0 }"
                :style="{ animationDelay: (index * 0.05) + 's' }"
                @click="goToPostDetail(item._raw)"
              >
                <div class="post-card-inner">
                  <!-- 头部：头像 + 用户信息 + 缩略图 -->
                  <div class="feed-header">
                    <div class="avatar-ring">
                      <img v-if="item._raw.user?.avatar" class="feed-avatar" :src="item._raw.user.avatar" alt="" @error="onAvatarError" />
                      <div v-else class="feed-avatar feed-avatar-placeholder">{{ getInitial(item._raw.user?.nickname) }}</div>
                    </div>
                    <div class="feed-user-info">
                      <span class="feed-username">{{ item._raw.user?.nickname || '邻居' }}</span>
                      <div class="feed-meta">
                        <span class="feed-time"><AppIcon name="clock" :size="12" />{{ formatTime(item._raw.created_at) }}</span>
                        <span v-if="item._raw.location" class="feed-location"><AppIcon name="map-pin" :size="12" />{{ item._raw.location }}</span>
                      </div>
                    </div>
                    <div v-if="item._raw.images && item._raw.images.length > 0" class="post-thumb-wrap" @click.stop="previewImage(item._raw.images, 0)">
                      <img class="post-thumb" :src="item._raw.images[0]" alt="动态配图" />
                      <span v-if="item._raw.images.length > 1" class="post-thumb-count"><AppIcon name="image" :size="11" />{{ item._raw.images.length }}</span>
                    </div>
                  </div>

                  <!-- 文字内容（折叠） -->
                  <div class="post-text-wrap">
                    <p class="post-text-clamp">{{ item._raw.content }}</p>
                  </div>

                  <!-- 操作栏 -->
                  <div class="feed-actions">
                    <div class="feed-action" :class="{ liked: item._raw.is_liked }" role="button" tabindex="0" title="点赞" @click.stop="handleLikePost(item._raw)" @keydown.enter.stop="handleLikePost(item._raw)">
                      <AppIcon class="action-icon" :class="{ 'heart-beat': item._raw.is_liked }" name="heart" :size="18" :filled="item._raw.is_liked" />
                      <span class="action-count">{{ item._raw.like_count || 0 }}</span>
                    </div>
                    <div class="feed-action" role="button" tabindex="0" title="评论" @click.stop="showComments(item._raw)" @keydown.enter.stop="showComments(item._raw)">
                      <AppIcon class="action-icon" name="comment" :size="18" />
                      <span class="action-count">{{ item._raw.comment_count || 0 }}</span>
                    </div>
                    <div class="feed-action feed-action-static" title="浏览量">
                      <AppIcon class="action-icon" name="eye" :size="18" />
                      <span class="action-count">{{ item._raw.view_count || 0 }}</span>
                    </div>
                    <div class="feed-action feed-action-share" role="button" tabindex="0" title="分享" @click.stop="sharePost(item._raw)" @keydown.enter.stop="sharePost(item._raw)">
                      <AppIcon class="action-icon" name="share" :size="17" />
                      <span class="action-label">分享</span>
                    </div>
                  </div>
                </div>
              </article>
            </template>
          </div>

          <div v-if="hasMore && posts.length > 0" class="load-more-wrapper">
            <span v-if="!loadingMore" class="load-more-btn" @click="handleLoadMore">加载更多</span>
            <div v-else class="loading-more">
              <div class="loading-spinner small"></div>
              <span>加载中...</span>
            </div>
          </div>

          <div v-if="!hasMore && posts.length > 0 && feedFilter !== 'activity'" class="no-more">
            <span class="no-more-text"><AppIcon name="leaf" :size="14" />已经到底啦，去和邻居聊聊吧</span>
          </div>

          <div class="safe-area-bottom"></div>
        </div>
      </div>
    </main>

    <div v-if="showCommentModal" class="comment-mask" @click="hideComments">
      <div class="comment-panel" @click.stop>
        <div class="comment-header">
          <span class="comment-title">评论 ({{ currentPost?.comment_count || 0 }})</span>
          <span class="comment-close" @click="hideComments"><AppIcon name="close" :size="20" /></span>
        </div>

        <div class="comment-list">
          <div v-if="commentLoading && comments.length === 0" class="comment-loading">
            <div class="loading-spinner small"></div>
          </div>
          <EmptyState v-else-if="comments.length === 0" icon="message-circle" title="暂无评论" description="快来抢沙发吧！" />
          <div v-else class="comment-item" v-for="comment in comments" :key="comment.id">
            <img v-if="comment.user?.avatar" class="comment-avatar" :src="comment.user.avatar" @error="onAvatarError" />
            <div v-else class="comment-avatar comment-avatar-placeholder">{{ getInitial(comment.user?.nickname) }}</div>
            <div class="comment-content">
              <span class="comment-user">{{ comment.user?.nickname || '邻居' }}</span>
              <span class="comment-text">{{ comment.content }}</span>
              <span class="comment-time">{{ formatTime(comment.created_at) }}</span>
            </div>
          </div>
        </div>

        <div class="comment-input-wrapper">
          <input class="comment-input" v-model="commentText" placeholder="说点什么..." :disabled="!isLoggedIn" @keyup.enter="handleSubmitComment" />
          <div class="comment-submit" :class="{ disabled: !commentText.trim() || !isLoggedIn }" @click="handleSubmitComment">
            <span>发送</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showImagePreview" class="image-preview-mask" @click="closeImagePreview">
      <div class="image-preview-container" @click.stop>
        <div class="image-preview-close" @click="closeImagePreview"><AppIcon name="close" :size="20" /></div>
        <div class="image-preview-swiper" @touchstart="onImagePreviewTouchStart" @touchmove="onImagePreviewTouchMove" @touchend="onImagePreviewTouchEnd">
          <div class="image-preview-wrapper" :style="{ transform: 'translateX(' + (-currentPreviewIndex * 100) + '%)' }">
            <div v-for="(img, index) in previewImages" :key="index" class="image-preview-item">
              <img :src="img" class="image-preview-img" />
            </div>
          </div>
        </div>
        <div class="image-preview-counter">{{ currentPreviewIndex + 1 }} / {{ previewImages.length }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import type { Post, Comment, Activity } from '../../types/models'
import { activityService } from '../../services/activityService'
import { healthService } from '../../services/healthService'
import { useAuth } from '../../store'
import { toastSuccess, toastError, toastInfo } from '../../utils/toast'
import { navigateTo, switchTab } from '../../utils/router'
import { showLoginGuide, setLoginRedirect } from '../../utils/auth'
import { usePosts } from '../../composables/usePosts'
import { useLocation } from '../../composables/useLocation'
import { getLocation } from '../../utils/location'
import {
  canStartPull,
  dampenPullDistance,
  getPullIndicatorOffset,
  isPullReady,
  resolvePullAxis,
  resolvePullPhase,
  type PullAxis
} from '../../utils/pullRefresh'
import SkeletonLoader from '../../components/SkeletonLoader.vue'
import EmptyState from '../../components/EmptyState.vue'
import ErrorBoundary from '../../components/ErrorBoundary.vue'
import AppIcon from '../../components/AppIcon.vue'
import NavBar from '../../components/NavBar.vue'

const { initAuth, isLoggedIn, user } = useAuth()
const {
  posts,
  loading,
  error,
  hasMore,
  currentPage,
  fetchPosts,
  loadMorePosts,
  refreshPosts,
  likePost,
  submitComment,
  loadComments
} = usePosts()
const {
  communityName,
  locating,
  chooseLocation,
  locationResult,
  locationError,
  cityDistrict,
  startAutoLocate,
  cleanup: cleanupLocation
} = useLocation()

const statusBarHeight = ref(20)
let pageHiddenAt = 0

const refreshing = ref(false)
const refreshDone = ref(false)
const loadingMore = ref(false)
const currentBanner = ref(0)
let bannerTimer: any = null
let refreshFeedbackTimer: ReturnType<typeof setTimeout> | null = null
let indexDisposed = false
const pageEl = ref<HTMLElement | null>(null)
const pullDistance = ref(0)
let pullTouchId: number | null = null
let pullStartX = 0
let pullStartY = 0
let pullAxis: PullAxis = 'undecided'

let bannerTouchStartX = 0
let bannerTouchMoveX = 0

const showImagePreview = ref(false)
const previewImages = ref<string[]>([])
const currentPreviewIndex = ref(0)
let imagePreviewTouchStartX = 0
let imagePreviewTouchMoveX = 0

const pullPhase = computed(() => resolvePullPhase({
  refreshing: refreshing.value,
  refreshDone: refreshDone.value,
  distance: pullDistance.value
}))
const pullingActive = computed(() => pullPhase.value === 'refreshing' || pullPhase.value === 'success')
const pullIndicatorOffset = computed(() => getPullIndicatorOffset(
  pullDistance.value,
  pullingActive.value
))
const pullRefreshLabel = computed(() => {
  switch (pullPhase.value) {
    case 'ready': return '松手刷新'
    case 'refreshing': return '正在刷新…'
    case 'success': return '刷新完成'
    case 'pulling': return '继续下拉刷新'
    default: return ''
  }
})
const contentPullStyle = computed(() => ({
  transform: `translate3d(0, ${pullDistance.value}px, 0)`,
  transition: pullDistance.value > 0 ? 'none' : 'transform 0.26s cubic-bezier(0.22, 0.8, 0.3, 1)'
}))

const banners = ref([
  {
    eyebrow: '周末限定 · 邻里市集',
    title: '周末邻里集市',
    desc: '欢迎来摆摊、淘宝、串门，把周末过成节日',
    cta: '去集市看看',
    bgColor: 'radial-gradient(120% 150% at 88% 8%, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0) 52%), linear-gradient(118deg, #F4A978 0%, #FBD2AF 48%, #FFF1E0 100%)',
    icon: 'store'
  },
  {
    eyebrow: '公益同行 · 老人关怀',
    title: '老人关怀计划',
    desc: '陪聊、代购、健康问候，志愿者正在招募中',
    cta: '报名做志愿者',
    bgColor: 'radial-gradient(120% 150% at 88% 8%, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0) 54%), linear-gradient(118deg, #FFC9A0 0%, #FFE2C6 46%, #FFF4E7 100%)',
    icon: 'heart'
  },
  {
    eyebrow: '邻里共创 · 创业沙龙',
    title: '社区创业沙龙',
    desc: '把兴趣变成生意，让邻居先成为你的客户',
    cta: '来沙龙坐坐',
    bgColor: 'radial-gradient(120% 150% at 88% 8%, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0) 50%), linear-gradient(118deg, #A8D2BF 0%, #D5EBDD 52%, #F7FBF1 100%)',
    icon: 'trending-up'
  }
])

const weekdayNames = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
const now = new Date()
const headerDate = `${now.getMonth() + 1}月${now.getDate()}日 ${weekdayNames[now.getDay()]}`
const greeting = (() => {
  const hour = now.getHours()
  if (hour < 6) return '夜深了'
  if (hour < 11) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})()
const displayName = computed(() => {
  if (!isLoggedIn.value) return '邻居'
  return user.value?.nickname?.trim() || '邻居'
})

async function retryLocation() {
  if (locating.value) return
  const result = await chooseLocation({ registeredCommunity: user.value?.community })
  if (!result) {
    toastInfo(locationError.value || '暂未获取到位置，可以稍后再试或直接浏览社区')
  } else if (result.provider === 'network') {
    toastInfo(`已获取所在城市：${result.city || result.district}`)
  } else {
    toastSuccess('已定位到当前位置')
  }
}

const quickActions = ref([
  { id: 'health', name: '健康打卡', icon: 'heart', path: '/pages/health/index', hint: '记下今天的健康状态', badge: '未打卡' },
  { id: 'help', name: '邻里互助', icon: 'handshake', path: '/pages/ai-helper/index', hint: '看看谁需要搭把手', badge: '' },
  { id: 'activity', name: '活动大厅', icon: 'calendar', path: '/pages/activities/index', hint: '找邻居一起出门', badge: '' },
  { id: 'publish', name: '分享此刻', icon: 'edit', path: '/pages/post/create', hint: '记下楼下的小美好', badge: '' }
])

const healthBadge = ref('去打卡')
async function loadQuickBadges() {
  try {
    if (isLoggedIn.value) {
      const res = await healthService.getRecords()
      const records = (res && res.items) || []
      const today = new Date()
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      const hasChecked = records.some((r: any) => r.date === todayStr)
      healthBadge.value = hasChecked ? '已打卡' : '去打卡'
    } else {
      healthBadge.value = '去打卡'
    }
  } catch (e) {
    healthBadge.value = '去打卡'
  }
}

type FeedFilter = 'all' | 'activity' | 'post'
const feedFilter = ref<FeedFilter>('all')

const activities = ref<Activity[]>([])
const hotActivities = ref<Activity[]>([])
const recentActivities = ref<Activity[]>([])

/** 正在进行中的活动（首页只展示活动时间范围内的活动） */
const liveActivities = computed(() => {
  const timestamp = Date.now()
  return hotActivities.value.filter(
    (act) => act.start_time && timestamp >= act.start_time && (!act.end_time || timestamp <= act.end_time)
  )
})

const feedTabs = computed<Array<{ key: FeedFilter; label: string; icon: string; count: number }>>(() => [
  { key: 'all', label: '全部', icon: 'grid', count: posts.value.length + liveActivities.value.length },
  { key: 'activity', label: '活动', icon: 'calendar', count: liveActivities.value.length },
  { key: 'post', label: '动态', icon: 'message-circle', count: posts.value.length }
])

/** 空态文案跟随当前筛选，避免在「活动」页提示去发动态 */
const feedEmptyState = computed(() => {
  if (feedFilter.value === 'activity') {
    return { icon: 'calendar', title: '暂无活动', description: '这里还没有正在进行的活动，稍后再来看看吧' }
  }
  if (feedFilter.value === 'post') {
    return { icon: 'message-circle', title: '暂无动态', description: '社区还没有动态，快来发第一条吧' }
  }
  return { icon: 'book-open', title: '暂无内容', description: '社区还没有动态或活动，快来发第一条吧' }
})

/** 合并活动 + 动态的统一 feed */
const unifiedFeed = computed(() => {
  const items: Array<{
    id: string
    _type: 'activity' | 'post'
    _raw: any
    title: string
    sortTime: number
  }> = []

  // 添加活动项（仅展示进行中的活动）
  if (feedFilter.value === 'all' || feedFilter.value === 'activity') {
    for (const act of liveActivities.value) {
      items.push({
        id: 'act-' + act.id,
        _type: 'activity',
        _raw: act,
        title: act.title,
        sortTime: -(act.current_participants * 100000 + (act.start_time || 0))
      })
    }
  }

  // 添加动态项
  if (feedFilter.value === 'all' || feedFilter.value === 'post') {
    for (const post of posts.value) {
      items.push({
        id: 'post-' + post.id,
        _type: 'post',
        _raw: post,
        title: post.content || '',
        sortTime: -(post.created_at || 0)
      })
    }
  }

  // 按时间倒序（活动按参与热度+时间综合排序）
  items.sort((a, b) => b.sortTime - a.sortTime)
  return items
})

async function fetchActivities(showError: boolean = true): Promise<boolean> {
  try {
    const response = await activityService.getActivities({ limit: 20 })
    activities.value = response.items

    hotActivities.value = [...activities.value]
      .sort((a, b) => b.current_participants - a.current_participants)
      .slice(0, 4)

    recentActivities.value = [...activities.value]
      .sort((a, b) => a.start_time - b.start_time)
      .slice(0, 3)
    return true
  } catch (err) {
    if (showError) toastError('活动加载失败')
    return false
  }
}

const showCommentModal = ref(false)
const currentPost = ref<Post | null>(null)
const comments = ref<Comment[]>([])
const commentText = ref('')
const commentLoading = ref(false)

function getBannerTransform(index: number) {
  const diff = index - currentBanner.value
  return `translateX(${diff * 100}%)`
}

function goToBanner(index: number) {
  stopBannerAutoPlay()
  currentBanner.value = index
  startBannerAutoPlay()
}

function onBannerTouchStart(e: TouchEvent) {
  bannerTouchStartX = e.touches[0].clientX
  stopBannerAutoPlay()
}

function onBannerTouchMove(e: TouchEvent) {
  bannerTouchMoveX = e.touches[0].clientX
}

function onBannerTouchEnd() {
  const diff = bannerTouchStartX - bannerTouchMoveX
  if (Math.abs(diff) > 50) {
    if (diff > 0) {
      currentBanner.value = (currentBanner.value + 1) % banners.value.length
    } else {
      currentBanner.value = (currentBanner.value - 1 + banners.value.length) % banners.value.length
    }
  }
  startBannerAutoPlay()
}

function resetPullGesture() {
  pullTouchId = null
  pullAxis = 'undecided'
  pullDistance.value = 0
}

function findPullTouch(list: TouchList): Touch | null {
  for (let i = 0; i < list.length; i++) {
    if (list[i].identifier === pullTouchId) return list[i]
  }
  return null
}

function onPullTouchStart(e: TouchEvent) {
  // 页面已滚动、双指缩放、刷新中或打开图片预览时，不接管这组触摸。
  if (!canStartPull({
    scrollY: window.scrollY || document.documentElement.scrollTop || 0,
    touchCount: e.touches.length,
    refreshing: refreshing.value || refreshDone.value,
    imagePreviewOpen: showImagePreview.value
  })) {
    resetPullGesture()
    return
  }
  const touch = e.touches[0]
  pullTouchId = touch.identifier
  pullStartX = touch.clientX
  pullStartY = touch.clientY
  pullAxis = 'undecided'
  pullDistance.value = 0
}

function onPullTouchMove(e: TouchEvent) {
  if (pullTouchId === null) return
  const touch = findPullTouch(e.touches)
  if (!touch) {
    resetPullGesture()
    return
  }
  const deltaX = touch.clientX - pullStartX
  const deltaY = touch.clientY - pullStartY
  if (pullAxis === 'undecided') {
    pullAxis = resolvePullAxis(deltaX, deltaY)
  }
  if (pullAxis === 'horizontal') {
    // 横向轮播交给 banner 自己处理，本组手势不再参与刷新。
    pullTouchId = null
    pullDistance.value = 0
    return
  }
  if (pullAxis !== 'vertical') return
  // 手势开始时必须在顶部；页面一旦离开顶部或手指上推，立即归还给原生滚动。
  if ((window.scrollY || document.documentElement.scrollTop || 0) > 0 || deltaY <= 0) {
    resetPullGesture()
    return
  }
  if (e.cancelable) e.preventDefault()
  pullDistance.value = dampenPullDistance(deltaY)
}

function onPullTouchEnd(e: TouchEvent) {
  if (pullTouchId === null) return
  // 仍有手指在屏幕上（多指操作）时放弃，不刷新。
  if (e.touches.length > 0) {
    resetPullGesture()
    return
  }
  const shouldRefresh = pullAxis === 'vertical' && isPullReady(pullDistance.value)
  resetPullGesture()
  if (shouldRefresh && !refreshing.value) void handleRefresh()
}

function onPullTouchCancel() {
  resetPullGesture()
}

async function handleRefresh(): Promise<boolean> {
  if (refreshing.value || indexDisposed) return false
  if (refreshFeedbackTimer) {
    clearTimeout(refreshFeedbackTimer)
    refreshFeedbackTimer = null
  }
  refreshDone.value = false
  refreshing.value = true
  let succeeded = false
  try {
    const [postsOk, activitiesOk] = await Promise.all([
      refreshPosts(),
      fetchActivities(false),
      loadQuickBadges()
    ])
    // 用户可能在刷新途中切走页面：不再向已离开的场景更新状态。
    if (indexDisposed) return false
    if (postsOk && activitiesOk) {
      succeeded = true
      refreshDone.value = true
      refreshFeedbackTimer = setTimeout(() => {
        refreshDone.value = false
        refreshFeedbackTimer = null
      }, 1400)
    } else {
      toastError('首页刷新失败，请检查网络后重试')
    }
  } catch (err) {
    if (indexDisposed) return false
    console.warn('首页刷新失败:', err)
    toastError('首页刷新失败，请检查网络后重试')
  } finally {
    if (!indexDisposed) {
      refreshing.value = false
    }
  }
  return succeeded
}

async function handleLoadMore() {
  if (loadingMore.value || !hasMore.value) return
  loadingMore.value = true
  await loadMorePosts()
  loadingMore.value = false
}

async function handleLikePost(post: Post) {
  if (!isLoggedIn.value) {
    setLoginRedirect(window.location.hash.replace('#', '') || '/pages/index/index')
    showLoginGuide()
    return
  }
  try {
    await likePost(post)
    toastSuccess('已点赞')
  } catch {
    toastError('操作失败，请重试')
  }
}

async function showComments(post: Post) {
  currentPost.value = post
  showCommentModal.value = true
  commentText.value = ''
  comments.value = []
  await handleLoadComments(post.id)
}

function hideComments() {
  showCommentModal.value = false
  currentPost.value = null
  comments.value = []
  commentText.value = ''
}

async function handleLoadComments(postId: string) {
  commentLoading.value = true
  comments.value = await loadComments(postId)
  commentLoading.value = false
}

async function handleSubmitComment() {
  if (!commentText.value.trim() || !currentPost.value) return

  if (!isLoggedIn.value) {
    setLoginRedirect(window.location.hash.replace('#', '') || '/pages/index/index')
    showLoginGuide()
    return
  }

  const result = await submitComment(currentPost.value.id, commentText.value.trim())
  if (result) {
    comments.value = [result, ...comments.value]
    commentText.value = ''
  }
}

function formatTime(timestamp: number | string): string {
  const now = Date.now()
  // 后端时间戳为秒（<1e12），前端 Date.now() 为毫秒，统一转毫秒比较
  const ms = typeof timestamp === 'number'
    ? (timestamp > 1e12 ? timestamp : timestamp * 1000)
    : new Date(timestamp).getTime()
  const diff = now - ms

  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  const week = 7 * day
  const month = 30 * day

  if (diff < minute) {
    return '刚刚'
  } else if (diff < hour) {
    return Math.floor(diff / minute) + '分钟前'
  } else if (diff < day) {
    return Math.floor(diff / hour) + '小时前'
  } else if (diff < week) {
    return Math.floor(diff / day) + '天前'
  } else if (diff < month) {
    return Math.floor(diff / week) + '周前'
  } else {
    return Math.floor(diff / month) + '个月前'
  }
}

function formatShortTime(timestamp: number) {
  const date = new Date(timestamp > 1e12 ? timestamp : timestamp * 1000)
  const now = new Date()
  const diff = date.getTime() - now.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days === 0) {
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `今天 ${hours}:${minutes}`
  } else if (days === 1) {
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `明天 ${hours}:${minutes}`
  } else if (days > 0 && days < 7) {
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${weekdays[date.getDay()]} ${hours}:${minutes}`
  } else {
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${month}月${day}日`
  }
}

function formatFullDate(timestamp: number) {
  const date = new Date(timestamp > 1e12 ? timestamp : timestamp * 1000)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const weekday = weekdays[date.getDay()]
  return `${year}年${month}月${day}日 ${weekday} ${hours}:${minutes}`
}

function getActivityIcon(category: string): string {
  const map: Record<string, string> = {
    sports: 'activity',
    culture: 'book-open',
    charity: 'heart',
    party: 'star',
    other: 'megaphone'
  }
  return map[category] || 'megaphone'
}

function getActivityIconColor(category: string): string {
  const map: Record<string, string> = {
    sports: '#2E7D32',
    culture: '#A43742',
    charity: '#D64545',
    party: '#E8830C',
    other: '#CA6A2B'
  }
  return map[category] || '#CA6A2B'
}

function getActivityCoverBg(category: string) {
  const map: Record<string, string> = {
    sports: '#C8E6C9',
    culture: '#F5E9EB',
    charity: '#E8F5E9',
    party: '#FFE0B2',
    other: '#F9F0EA'
  }
  return map[category] || '#F5F5F0'
}

function getActivityGradient(category: string): string {
  const map: Record<string, string> = {
    sports: 'linear-gradient(140deg, #6F927C, #3F6658)',
    culture: 'linear-gradient(140deg, #B08A9E, #996671)',
    charity: 'linear-gradient(140deg, #E6A084, #C96F5A)',
    party: 'linear-gradient(140deg, #E9BB7E, #CF9354)',
    other: 'linear-gradient(140deg, #BBA695, #9C7C64)'
  }
  return map[category] || 'linear-gradient(140deg, #BBA695, #9C7C64)'
}

function getActivityStatusText(activity: any): string {
  const now = Date.now()
  if (activity.status === 'completed' || activity.status === 'cancelled') {
    return '已结束'
  }
  if (activity.start_time && now < activity.start_time) {
    return '即将开始'
  }
  return '进行中'
}

function getActivityEmoji(category: string): string {
  const map: Record<string, string> = {
    sports: 'activity',
    culture: 'book-open',
    charity: 'heart',
    party: 'star',
    other: 'megaphone'
  }
  return map[category] || 'megaphone'
}

function getInitial(nickname?: string): string {
  return (nickname?.[0] || '邻').toUpperCase()
}

function onAvatarError(e: Event) {
  const target = e.target as HTMLImageElement
  target.style.display = 'none'
}

function goToSearch() {
  navigateTo('/pages/search/index')
}

function handleQuickAction(action: any) {
  navigateTo(action.path)
}

function goToActivityDetail(id: string) {
  navigateTo(`/pages/activities/detail?id=${id}`)
}

function goToPostDetail(post: Post) {
  navigateTo(`/pages/post/detail?id=${post.id}`)
}

function goToActivities() {
  navigateTo('/pages/activities/index')
}

function sharePost(post: Post) {
  const postUrl = `${window.location.origin}/pages/post/detail?id=${encodeURIComponent(post.id)}`
  if (navigator.share) {
    navigator.share({
      title: '邻里社区',
      text: post.content,
      url: postUrl
    }).catch(() => {})
  } else {
    navigator.clipboard.writeText(postUrl).then(() => {
      toastSuccess('链接已复制到剪贴板')
    }).catch(() => {})
  }
}

function previewImage(images: string[], index: number) {
  previewImages.value = images
  currentPreviewIndex.value = index
  showImagePreview.value = true
  document.body.style.overflow = 'hidden'
}

function closeImagePreview() {
  showImagePreview.value = false
  document.body.style.overflow = ''
}

function onImagePreviewTouchStart(e: TouchEvent) {
  imagePreviewTouchStartX = e.touches[0].clientX
}

function onImagePreviewTouchMove(e: TouchEvent) {
  imagePreviewTouchMoveX = e.touches[0].clientX
}

function onImagePreviewTouchEnd() {
  const diff = imagePreviewTouchStartX - imagePreviewTouchMoveX
  if (Math.abs(diff) > 50) {
    if (diff > 0 && currentPreviewIndex.value < previewImages.value.length - 1) {
      currentPreviewIndex.value++
    } else if (diff < 0 && currentPreviewIndex.value > 0) {
      currentPreviewIndex.value--
    }
  }
}

function startBannerAutoPlay() {
  stopBannerAutoPlay()
  bannerTimer = setInterval(() => {
    currentBanner.value = (currentBanner.value + 1) % banners.value.length
  }, 4000)
}

function stopBannerAutoPlay() {
  if (bannerTimer) {
    clearInterval(bannerTimer)
    bannerTimer = null
  }
}

onMounted(() => {
  indexDisposed = false
  initAuth()
  statusBarHeight.value = 20
  Promise.all([fetchPosts(1, true), fetchActivities(), loadQuickBadges()])
  startBannerAutoPlay()
  // touchmove 需要非 passive 才能在确认纵向下拉后阻止浏览器原生滚动。
  pageEl.value?.addEventListener('touchmove', onPullTouchMove, { passive: false })

  const runAutoLocate = () => {
    startAutoLocate(user.value?.community)
  }
  const autoTimer = setTimeout(runAutoLocate, 600)

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      pageHiddenAt = Date.now()
      resetPullGesture()
      return
    }
    if (document.visibilityState === 'visible') {
      if (pageHiddenAt > 0 && (Date.now() - pageHiddenAt > 30 * 1000)) {
        setTimeout(runAutoLocate, 300)
      }
    }
  }
  document.addEventListener('visibilitychange', onVisibility)

  ;(window as any).__indexCleanup = () => {
    indexDisposed = true
    clearTimeout(autoTimer)
    if (refreshFeedbackTimer) {
      clearTimeout(refreshFeedbackTimer)
      refreshFeedbackTimer = null
    }
    refreshDone.value = false
    refreshing.value = false
    resetPullGesture()
    pageEl.value?.removeEventListener('touchmove', onPullTouchMove)
    document.removeEventListener('visibilitychange', onVisibility)
    cleanupLocation()
  }
})

onUnmounted(() => {
  stopBannerAutoPlay()
  if (showImagePreview.value) {
    document.body.style.overflow = ''
  }
  if (typeof (window as any).__indexCleanup === 'function') {
    ;(window as any).__indexCleanup()
  }
})
</script>

<style scoped src="../../styles/home.css"></style>
<style scoped src="../../styles/home-v5.css"></style>
