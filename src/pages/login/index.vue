<template>
  <div class="page">
    <div class="auth-container">
      <!-- 背景装饰 -->
      <div class="bg-decoration">
        <div class="bg-circle bg-circle-1"></div>
        <div class="bg-circle bg-circle-2"></div>
        <div class="bg-circle bg-circle-3"></div>
      </div>

      <!-- 主内容区 -->
      <div class="auth-card">
        <!-- Logo区域 -->
        <div class="logo-section">
          <div class="logo-wrapper">
            <div class="logo">
              <AppIcon name="home" class="logo-emoji" />
            </div>
          </div>
          <h1 class="app-title">邻里社区</h1>
          <p class="app-subtitle">连接邻里，共建美好社区</p>
        </div>

        <!-- 标签切换 -->
        <div class="tab-switch">
          <div 
            class="tab-item" 
            :class="{ active: currentTab === 'login' }"
            @click="switchTab('login')"
          >
            <AppIcon name="lock" class="tab-icon" />
            <span class="tab-text">登录</span>
          </div>
          <div 
            class="tab-item" 
            :class="{ active: currentTab === 'register' }"
            @click="switchTab('register')"
          >
            <AppIcon name="edit" class="tab-icon" />
            <span class="tab-text">注册</span>
          </div>
        </div>

        <!-- 表单内容 -->
        <div class="form-content">
          <!-- 登录表单 -->
          <Transition name="slide-fade">
            <div v-if="currentTab === 'login'" key="login" class="form-panel">
              <!-- 邮箱登录 -->
              <div class="input-group" :class="{ error: loginForm.emailError }">
                <label class="input-label">
                  <AppIcon name="message-circle" class="label-icon" />
                  邮箱
                </label>
                <div class="input-wrapper" :class="{ focused: loginForm.emailFocused }">
                  <input 
                    v-model="loginForm.email"
                    type="email"
                    maxlength="254"
                    autocomplete="email"
                    inputmode="email"
                    placeholder="请输入邮箱，例如 name@example.com"
                    @focus="loginForm.emailFocused = true"
                    @blur="validateLoginEmail"
                    @input="loginForm.emailError = ''"
                    class="input-field"
                  />
                  <span v-if="isLoginEmailValid" class="input-valid">✓</span>
                </div>
                <span v-if="loginForm.emailError" class="error-hint">{{ loginForm.emailError }}</span>
              </div>

              <!-- 密码输入 -->
              <div class="input-group" :class="{ error: loginForm.passwordError }">
                <label class="input-label">
                  <AppIcon name="lock" class="label-icon" />
                  密码
                </label>
                <div class="input-wrapper" :class="{ focused: loginForm.passwordFocused }">
                  <input 
                    v-model="loginForm.password"
                    :type="loginForm.showPassword ? 'text' : 'password'"
                    maxlength="128"
                    autocomplete="current-password"
                    placeholder="请输入密码"
                    @focus="loginForm.passwordFocused = true"
                    @blur="validateLoginPassword"
                    @input="loginForm.passwordError = ''"
                    class="input-field"
                  />
                  <span 
                    class="toggle-password" 
                    @click="loginForm.showPassword = !loginForm.showPassword"
                  >
                  <AppIcon :name="loginForm.showPassword ? 'eye' : 'eye-off'" class="toggle-password" />
                  </span>
                </div>
                <span v-if="loginForm.passwordError" class="error-hint">{{ loginForm.passwordError }}</span>
              </div>

              <!-- 登录按钮 -->
              <button 
                class="submit-btn"
                :class="{ loading: loginForm.isLoading, disabled: !canLogin }"
                :disabled="!canLogin || loginForm.isLoading"
                @click="handleLogin"
              >
                <span v-if="!loginForm.isLoading">登录</span>
                <span v-else class="loading-indicator">
                  <span class="spinner"></span>
                  登录中...
                </span>
              </button>

              <!-- 忘记密码 -->
              <div class="forgot-password">
                <span @click="handleForgotPassword">忘记密码？</span>
              </div>
            </div>
          </Transition>

          <!-- 注册表单 -->
          <Transition name="slide-fade">
            <div v-if="currentTab === 'register'" key="register" class="form-panel">
              <!-- 邮箱输入 -->
              <div class="input-group" :class="{ error: registerForm.emailError }">
                <label class="input-label">
                  <AppIcon name="message-circle" class="label-icon" />
                  邮箱
                </label>
                <div class="input-wrapper" :class="{ focused: registerForm.emailFocused }">
                  <input
                    v-model="registerForm.email"
                    type="email"
                    maxlength="254"
                    autocomplete="email"
                    inputmode="email"
                    placeholder="请输入邮箱，例如 name@example.com"
                    @focus="registerForm.emailFocused = true"
                    @blur="validateRegisterEmail"
                    @input="registerForm.emailError = ''"
                    class="input-field"
                  />
                  <span v-if="isRegisterEmailValid" class="input-valid">✓</span>
                </div>
                <span v-if="registerForm.emailError" class="error-hint">{{ registerForm.emailError }}</span>
                <span v-else class="account-field-tip">邮箱将作为登录账号，不区分大小写</span>
              </div>

              <!-- 密码输入 -->
              <div class="input-group" :class="{ error: registerForm.passwordError }">
                <label class="input-label">
                  <AppIcon name="lock" class="label-icon" />
                  密码
                </label>
                <div class="input-wrapper" :class="{ focused: registerForm.passwordFocused }">
                  <input 
                    v-model="registerForm.password"
                    :type="registerForm.showPassword ? 'text' : 'password'"
                    maxlength="128"
                    autocomplete="new-password"
                    placeholder="请输入密码（至少6位）"
                    @focus="registerForm.passwordFocused = true"
                    @blur="validateRegisterPassword"
                    @input="registerForm.passwordError = ''"
                    class="input-field"
                  />
                  <span 
                    class="toggle-password" 
                    @click="registerForm.showPassword = !registerForm.showPassword"
                  >
                  <AppIcon :name="registerForm.showPassword ? 'eye' : 'eye-off'" class="toggle-password" />
                  </span>
                </div>
                <span v-if="registerForm.passwordError" class="error-hint">{{ registerForm.passwordError }}</span>
              </div>

              <!-- 确认密码 -->
              <div class="input-group" :class="{ error: registerForm.confirmPasswordError }">
                <label class="input-label">
                  <AppIcon name="lock" class="label-icon" />
                  确认密码
                </label>
                <div class="input-wrapper" :class="{ focused: registerForm.confirmPasswordFocused }">
                  <input
                    v-model="registerForm.confirmPassword"
                    :type="registerForm.showConfirmPassword ? 'text' : 'password'"
                    maxlength="128"
                    autocomplete="new-password"
                    placeholder="请再次输入密码"
                    @focus="registerForm.confirmPasswordFocused = true"
                    @blur="validateRegisterConfirmPassword"
                    @input="registerForm.confirmPasswordError = ''"
                    class="input-field"
                  />
                  <span
                    class="toggle-password"
                    @click="registerForm.showConfirmPassword = !registerForm.showConfirmPassword"
                  >
                    <AppIcon :name="registerForm.showConfirmPassword ? 'eye' : 'eye-off'" class="toggle-password" />
                  </span>
                </div>
                <span v-if="registerForm.confirmPasswordError" class="error-hint">{{ registerForm.confirmPasswordError }}</span>
              </div>

              <!-- 昵称输入 -->
              <div class="input-group" :class="{ error: registerForm.nicknameError }">
                <label class="input-label">
                  <AppIcon name="user" class="label-icon" />
                  昵称
                </label>
                <div class="input-wrapper" :class="{ focused: registerForm.nicknameFocused }">
                  <input 
                    v-model="registerForm.nickname"
                    type="text"
                    maxlength="20"
                    placeholder="请输入昵称"
                    @focus="registerForm.nicknameFocused = true"
                    @blur="validateRegisterNickname"
                    @input="registerForm.nicknameError = ''"
                    class="input-field"
                  />
                  <span v-if="isRegisterNicknameValid" class="input-valid">✓</span>
                </div>
                <span v-if="registerForm.nicknameError" class="error-hint">{{ registerForm.nicknameError }}</span>
              </div>

              <!-- 用户协议 -->
              <div class="agreement-group">
                <label class="agreement-label">
                  <input 
                    type="checkbox" 
                    v-model="registerForm.agreed"
                    @change="registerForm.agreementError = ''"
                  />
                  <span class="checkmark"></span>
                  <span class="agreement-text">
                    我已阅读并同意
                    <span class="link-text" @click.stop="showAgreement = 'terms'">《用户协议》</span>
                    和
                    <span class="link-text" @click.stop="showAgreement = 'privacy'">《隐私政策》</span>
                  </span>
                </label>
                <span v-if="registerForm.agreementError" class="error-hint agreement-error">{{ registerForm.agreementError }}</span>
              </div>

              <!-- 注册按钮 -->
              <button 
                class="submit-btn"
                :class="{ loading: registerForm.isLoading, disabled: !canRegister }"
                :disabled="!canRegister || registerForm.isLoading"
                @click="handleRegister"
              >
                <span v-if="!registerForm.isLoading">注册</span>
                <span v-else class="loading-indicator">
                  <span class="spinner"></span>
                  注册中...
                </span>
              </button>
            </div>
          </Transition>
        </div>

        <!-- 底部提示 -->
        <div class="bottom-hint">
          <span v-if="currentTab === 'login'">还没有账号？</span>
          <span v-else>已有账号？</span>
          <span class="link-text" @click="switchTab(currentTab === 'login' ? 'register' : 'login')">
            {{ currentTab === 'login' ? '立即注册' : '立即登录' }}
          </span>
        </div>
      </div>

      <!-- 全局错误提示 -->
      <Transition name="toast">
        <div v-if="globalError" class="global-error">
          <span class="error-icon">⚠️</span>
          {{ globalError }}
        </div>
      </Transition>

      <!-- 协议弹窗 -->
      <div v-if="showAgreement" class="agreement-overlay" @click="showAgreement = null">
        <div class="agreement-modal" @click.stop>
          <div class="agreement-modal-title">{{ showAgreement === 'privacy' ? '隐私政策' : '用户协议' }}</div>
          <p class="agreement-modal-body">{{ agreementContent }}</p>
          <button class="agreement-modal-btn" @click="showAgreement = null">我知道了</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { toastSuccess, toastError } from '../../utils/toast'
import { showLoading, hideLoading } from '../../utils/ui'
import { useAuth } from '../../store'
import { authService } from '../../services/authService'
import { getAndClearLoginRedirect } from '../../utils/auth'
import { isValidEmail, normalizeAccount } from '../../utils/account'
// B11：社区列表统一引用单一数据源，避免与注册页下拉项不一致
import AppIcon from '../../components/AppIcon.vue'
import { navigateTo } from '../../utils/router'

const { setUser } = useAuth()


// 当前标签
const currentTab = ref<'login' | 'register'>('login')
const showAgreement = ref<'terms' | 'privacy' | null>(null)
const agreementContent = computed(() => showAgreement.value === 'privacy'
  ? '我们仅收集注册所需的邮箱和昵称，用于提供邻里社区服务；社区归属可在注册后按需补充。密码经加盐哈希保存，不会以明文存储或对外展示。你的个人内容按账号隔离保存。你可以随时在设置中管理个人资料与注销账号。'
  : '欢迎使用邻里社区。用户应遵守法律法规与公序良俗，不得发布虚假、侵权或骚扰他人的内容；平台有权对违规内容进行删除或限制发布。使用本服务即表示你理解并同意上述条款。'
)

// 全局错误
const globalError = ref('')
let globalErrorTimer: number | null = null

// 登录表单
const loginForm = reactive({
  email: '',
  password: '',
  showPassword: false,
  emailFocused: false,
  passwordFocused: false,
  emailError: '',
  passwordError: '',
  isLoading: false
})

// 注册表单
const registerForm = reactive({
  email: '',
  password: '',
  confirmPassword: '',
  nickname: '',
  showPassword: false,
  showConfirmPassword: false,
  emailFocused: false,
  passwordFocused: false,
  confirmPasswordFocused: false,
  nicknameFocused: false,
  emailError: '',
  passwordError: '',
  confirmPasswordError: '',
  nicknameError: '',
  agreementError: '',
  agreed: false,
  isLoading: false
})

// 忘记密码 - 跳转到忘记密码页
const handleForgotPassword = () => {
  navigateTo('/pages/login/forgot')
}

// 验证状态
const isLoginEmailValid = computed(() => isValidEmail(loginForm.email))
const isLoginPasswordValid = computed(() => loginForm.password.length >= 6)
const canLogin = computed(() => isLoginEmailValid.value && isLoginPasswordValid.value && !loginForm.isLoading)

const isRegisterEmailValid = computed(() => isValidEmail(registerForm.email))
const isRegisterPasswordValid = computed(() => registerForm.password.length >= 6 && registerForm.password.length <= 128)
const isRegisterConfirmPasswordValid = computed(() => registerForm.confirmPassword.length > 0 && registerForm.confirmPassword === registerForm.password)
const isRegisterNicknameValid = computed(() => registerForm.nickname.trim().length >= 2)
const canRegister = computed(() => 
  isRegisterEmailValid.value &&
  isRegisterPasswordValid.value && 
  isRegisterConfirmPasswordValid.value &&
  isRegisterNicknameValid.value && 
  registerForm.agreed && 
  !registerForm.isLoading
)

// 切换标签
const switchTab = (tab: 'login' | 'register') => {
  if (currentTab.value === tab) return
  currentTab.value = tab
  // 清除错误
  if (tab === 'login') {
    loginForm.emailError = ''
    loginForm.passwordError = ''
  } else {
    registerForm.emailError = ''
    registerForm.passwordError = ''
    registerForm.confirmPasswordError = ''
    registerForm.nicknameError = ''
    registerForm.agreementError = ''
  }
  globalError.value = ''
}

// 显示全局错误
const showGlobalError = (message: string) => {
  globalError.value = message
  if (globalErrorTimer) clearTimeout(globalErrorTimer)
  globalErrorTimer = window.setTimeout(() => {
    globalError.value = ''
  }, 5000)
}

// 登录验证：仅接受邮箱
const validateLoginEmail = () => {
  loginForm.emailFocused = false
  const value = loginForm.email.trim()
  if (!value) {
    loginForm.emailError = '请输入邮箱'
    return false
  }
  if (!isValidEmail(value)) {
    loginForm.emailError = '邮箱格式不正确'
    return false
  }
  loginForm.email = normalizeAccount(value)
  loginForm.emailError = ''
  return true
}

const validateLoginPassword = () => {
  loginForm.passwordFocused = false
  if (!loginForm.password) {
    loginForm.passwordError = '请输入密码'
    return false
  }
  if (loginForm.password.length < 6) {
    loginForm.passwordError = '密码至少6位'
    return false
  }
  loginForm.passwordError = ''
  return true
}

// 注册验证
const validateRegisterEmail = () => {
  registerForm.emailFocused = false
  if (!registerForm.email.trim()) {
    registerForm.emailError = '请输入邮箱'
    return false
  }
  if (!isValidEmail(registerForm.email)) {
    registerForm.emailError = '邮箱格式不正确'
    return false
  }
  registerForm.email = normalizeAccount(registerForm.email)
  registerForm.emailError = ''
  return true
}

const validateRegisterPassword = () => {
  registerForm.passwordFocused = false
  if (!registerForm.password) {
    registerForm.passwordError = '请输入密码'
    return false
  }
  if (registerForm.password.length < 6 || registerForm.password.length > 128) {
    registerForm.passwordError = '密码长度需为6-128位'
    return false
  }
  registerForm.passwordError = ''
  return true
}

const validateRegisterConfirmPassword = () => {
  registerForm.confirmPasswordFocused = false
  if (!registerForm.confirmPassword) {
    registerForm.confirmPasswordError = '请再次输入密码'
    return false
  }
  if (registerForm.confirmPassword !== registerForm.password) {
    registerForm.confirmPasswordError = '两次输入的密码不一致'
    return false
  }
  registerForm.confirmPasswordError = ''
  return true
}

const validateRegisterNickname = () => {
  registerForm.nicknameFocused = false
  if (!registerForm.nickname.trim()) {
    registerForm.nicknameError = '请输入昵称'
    return false
  }
  if (registerForm.nickname.trim().length < 2) {
    registerForm.nicknameError = '昵称至少2个字符'
    return false
  }
  registerForm.nicknameError = ''
  return true
}

// 处理登录
const router = useRouter()

const handleLogin = async () => {
  loginForm.emailError = ''
  loginForm.passwordError = ''

  const valid = validateLoginEmail() && validateLoginPassword()
  if (!valid) return

  try {
    loginForm.isLoading = true
    showLoading('登录中...')

    const result: any = await authService.login({
      email: normalizeAccount(loginForm.email),
      password: loginForm.password
    })
    
    if (!result.token || !result.user) {
      throw new Error('登录数据异常')
    }
    
    setUser(result.user, result.token, result.userData)
    
    localStorage.setItem('token', result.token)
    localStorage.setItem('userInfo', JSON.stringify(result.user))
    
    hideLoading()
    loginForm.isLoading = false
    
    toastSuccess('登录成功')
    
    const redirectPath = getAndClearLoginRedirect()
    const targetPath = redirectPath || '/pages/index/index'
    
    setTimeout(async () => {
      await router.replace(targetPath)
    }, 300)
    
  } catch (e: any) {
    hideLoading()
    loginForm.isLoading = false
    const message = e?.message || '登录失败'
    showGlobalError(message)
  }
}

// 处理注册
const handleRegister = async () => {
  registerForm.emailError = ''
  registerForm.passwordError = ''
  registerForm.confirmPasswordError = ''
  registerForm.nicknameError = ''
  registerForm.agreementError = ''

  const valid = validateRegisterEmail() && validateRegisterPassword() && validateRegisterConfirmPassword() && validateRegisterNickname()
  if (!valid) return

  if (!registerForm.agreed) {
    registerForm.agreementError = '请先同意用户协议'
    return
  }

  try {
    registerForm.isLoading = true
    showLoading('注册中...')

    const payload: any = {
      email: normalizeAccount(registerForm.email),
      password: registerForm.password,
      confirmPassword: registerForm.confirmPassword,
      nickname: registerForm.nickname.trim()
    }
    const result: any = await authService.register(payload)
    setUser(result.user, result.token, result.userData)

    hideLoading()
    registerForm.isLoading = false
    toastSuccess('注册成功')

    setTimeout(async () => {
      await router.replace('/pages/index/index')
    }, 500)
  } catch (e: any) {
    hideLoading()
    registerForm.isLoading = false
    const message = e?.message || '注册失败'
    toastError(message)
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: var(--color-primary-gradient-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-lg);
}

.auth-container {
  width: 100%;
  max-width: 420px;
  position: relative;
}

/* 背景装饰 */
.bg-decoration {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.bg-circle {
  position: absolute;
  border-radius: 50%;
  opacity: 0.15;
  filter: blur(60px);
}

.bg-circle-1 {
  width: 400px;
  height: 400px;
  background: var(--color-primary);
  top: -100px;
  right: -100px;
}

.bg-circle-2 {
  width: 300px;
  height: 300px;
  background: var(--color-secondary);
  bottom: -50px;
  left: -50px;
}

.bg-circle-3 {
  width: 200px;
  height: 200px;
  background: var(--color-accent);
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

/* 主卡片 */
.auth-card {
  background: var(--color-bg-secondary);
  border-radius: 24px;
  padding: var(--spacing-2xl);
  box-shadow: var(--shadow-xl);
  position: relative;
  z-index: 1;
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

/* Logo区域 */
.logo-section {
  text-align: center;
  margin-bottom: var(--spacing-2xl);
}

.logo-wrapper {
  display: inline-block;
  padding: 4px;
  background: linear-gradient(135deg, rgba(255, 107, 53, 0.1), rgba(255, 183, 77, 0.1));
  border-radius: 24px;
  margin-bottom: var(--spacing-md);
}

.logo {
  width: 80px;
  height: 80px;
  background: var(--color-primary-gradient);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-glow);
  position: relative;
  overflow: hidden;
}

.logo::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
  animation: shimmer 3s ease-in-out infinite;
}

.logo-emoji {
  font-size: 40px;
  position: relative;
  z-index: 1;
}

.app-title {
  font-size: 28px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  margin: 0 0 var(--spacing-xs);
  letter-spacing: -0.02em;
}

.app-subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
  margin: 0;
}

/* 标签切换 */
.tab-switch {
  display: flex;
  background: var(--color-bg-tertiary);
  border-radius: 16px;
  padding: 4px;
  margin-bottom: var(--spacing-xl);
}

.tab-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: 12px;
  cursor: pointer;
  transition: all var(--transition-smooth);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
}

.tab-item.active {
  background: var(--color-primary-gradient);
  color: white;
  box-shadow: 0 4px 12px rgba(255, 107, 53, 0.3);
  transform: translateY(-1px);
}

.tab-icon {
  font-size: 18px;
}

.tab-text {
  font-size: var(--font-size-sm);
}

/* 表单内容 */
.form-content {
  min-height: 280px;
}

.form-panel {
  animation: fadeInUp 0.3s ease-out;
}

/* 输入组 */
.input-group {
  margin-bottom: var(--spacing-lg);
}

.input-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--spacing-sm);
}

.label-icon {
  font-size: 14px;
}

.input-wrapper {
  position: relative;
  background: var(--color-bg-tertiary);
  border-radius: 12px;
  padding: 0 var(--spacing-md);
  border: 2px solid transparent;
  transition: all var(--transition-smooth);
}

.input-wrapper.focused {
  border-color: var(--color-primary);
  background: var(--color-bg-secondary);
  box-shadow: 0 0 0 4px var(--color-primary-soft);
}

.select-wrapper {
  padding: 0;
}

.input-field {
  width: 100%;
  height: 48px;
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
  border: none;
  background: transparent;
  outline: none;
  padding: 0;
}

.select-field {
  cursor: pointer;
  appearance: none;
  padding: 0 var(--spacing-md);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'%3E%3Cpath fill='%23999' d='M7 10L3 6h8z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
}

.input-field::placeholder {
  color: var(--color-text-placeholder);
}

.toggle-password {
  position: absolute;
  right: var(--spacing-sm);
  top: 50%;
  transform: translateY(-50%);
  cursor: pointer;
  font-size: 18px;
  opacity: 0.6;
  transition: opacity var(--transition-fast);
}

.toggle-password:hover {
  opacity: 1;
}

.input-valid {
  position: absolute;
  right: var(--spacing-sm);
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-success);
  font-weight: bold;
  font-size: 16px;
}

.error-hint {
  display: block;
  font-size: 12px;
  color: var(--color-error);
  margin-top: 6px;
  animation: fadeIn 0.2s ease-out;
}

.agreement-error {
  margin-top: 0;
}

/* 用户协议 */
.agreement-group {
  margin-bottom: var(--spacing-lg);
}

.agreement-label {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  cursor: pointer;
}

.agreement-label input {
  display: none;
}

.checkmark {
  width: 18px;
  height: 18px;
  border: 2px solid var(--color-border-medium);
  border-radius: 4px;
  margin-top: 2px;
  flex-shrink: 0;
  position: relative;
  transition: all var(--transition-smooth);
}

.agreement-label input:checked + .checkmark {
  background: var(--color-primary-gradient);
  border-color: var(--color-primary);
}

.agreement-label input:checked + .checkmark::after {
  content: '✓';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-size: 10px;
  font-weight: bold;
}

.agreement-text {
  font-size: 12px;
  color: var(--color-text-tertiary);
  line-height: 1.5;
}

.link-text {
  color: var(--color-primary);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  transition: color var(--transition-fast);
}

.link-text:hover {
  color: var(--color-primary-dark);
}

.agreement-overlay {
  position: fixed; inset: 0; background: rgba(0, 0, 0, 0.45);
  display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 24px;
}
.agreement-modal {
  width: 100%; max-width: 360px; background: var(--color-bg-primary);
  border-radius: 16px; padding: 20px; box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);
}
.agreement-modal-title { font-size: 16px; font-weight: 600; color: var(--color-text-primary); margin-bottom: 10px; }
.agreement-modal-body { font-size: 13px; line-height: 1.7; color: var(--color-text-secondary); margin: 0 0 16px; }
.agreement-modal-btn {
  width: 100%; height: 40px; border: none; border-radius: 10px;
  background: var(--color-primary); color: #fff; font-size: 14px; cursor: pointer;
}

/* 提交按钮 */
.submit-btn {
  width: 100%;
  height: 48px;
  background: var(--color-primary-gradient);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  transition: all var(--transition-smooth);
  position: relative;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(255, 107, 53, 0.3);
}

.submit-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
  transition: left var(--transition-slow);
}

.submit-btn:hover:not(.disabled):not(.loading)::before {
  left: 100%;
}

.submit-btn:hover:not(.disabled):not(.loading) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 107, 53, 0.4);
}

.submit-btn:active:not(.disabled):not(.loading) {
  transform: translateY(0) scale(0.98);
}

.submit-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: var(--color-text-muted);
  box-shadow: none;
}

.submit-btn.loading {
  pointer-events: none;
}

.loading-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

/* 忘记密码 */
.forgot-password {
  text-align: right;
  margin-top: var(--spacing-sm);
}

.forgot-password span {
  font-size: 12px;
  color: var(--color-primary);
  cursor: pointer;
  transition: color var(--transition-fast);
}

.forgot-password span:hover {
  color: var(--color-primary-dark);
}

/* 底部提示 */
.bottom-hint {
  text-align: center;
  margin-top: var(--spacing-xl);
  padding-top: var(--spacing-lg);
  border-top: 1px solid var(--color-border-light);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.bottom-hint .link-text {
  margin-left: 4px;
}

/* 全局错误提示 */
.global-error {
  position: fixed;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--color-error);
  color: white;
  padding: 14px 28px;
  border-radius: 12px;
  font-size: var(--font-size-sm);
  display: flex;
  align-items: center;
  gap: 10px;
  box-shadow: var(--shadow-xl);
  z-index: 10000;
  max-width: 90%;
}

.error-icon {
  font-size: 18px;
}

/* 动画 */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@keyframes shimmer {
  0% { left: -100%; }
  100% { left: 100%; }
}

/* 过渡动画 */
.slide-fade-enter-active {
  transition: all 0.3s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.2s ease-in;
}

.slide-fade-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.slide-fade-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(-20px);
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-10px);
}

/* 响应式 */
@media (max-width: 480px) {
  .page {
    padding: var(--spacing-md);
  }

  .auth-card {
    padding: var(--spacing-xl);
    border-radius: 20px;
  }

  .logo {
    width: 68px;
    height: 68px;
    border-radius: 16px;
  }

  .logo-emoji {
    font-size: 34px;
  }

  .app-title {
    font-size: 24px;
  }

  .submit-btn {
    height: 44px;
  }
}

/* 注册方式切换与账号输入提示：沿用暖阳版陶土橙 / 米白语言 */
.account-kind {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding: 4px;
  margin-bottom: 18px;
  border-radius: 14px;
  background: rgba(200, 115, 69, 0.09);
  border: 1px solid rgba(200, 115, 69, 0.16);
}
.account-kind-option {
  border: 0;
  border-radius: 10px;
  padding: 9px 10px;
  background: transparent;
  color: #8a6a5a;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}
.account-kind-option.active {
  color: #6f3d25;
  background: #fffaf3;
  box-shadow: 0 3px 10px rgba(126, 74, 43, 0.12);
}
.account-kind-option:focus-visible {
  outline: 2px solid var(--color-primary, #c87345);
  outline-offset: 2px;
}
.account-field-tip {
  display: block;
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.5;
  color: #9a7e6d;
}
</style>
