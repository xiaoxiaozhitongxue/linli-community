<template>
  <div class="page">
    <div class="register-container">
      <!-- Logo区域 -->
      <div class="logo-section">
        <div class="logo">
          <AppIcon name="home" class="logo-emoji" />
        </div>
        <span class="app-name">邻里社区</span>
        <span class="app-slogan">连接邻里，共建美好社区</span>
      </div>

      <!-- 注册表单 -->
      <div class="form-section" :class="{ shake: isShaking }">
        <!-- 邮箱输入 -->
        <div class="input-group" :class="{ error: emailError }">
          <div class="input-label">邮箱</div>
          <div class="input-row" :class="{ focused: emailFocused }">
            <input
              class="input-field"
              type="email"
              v-model="email"
              placeholder="请输入邮箱，例如 name@example.com"
              maxlength="254"
              autocomplete="email"
              inputmode="email"
              @focus="onEmailFocus"
              @blur="onEmailBlur"
              @input="onEmailInput"
            />
            <span class="input-icon" :class="{ valid: emailValid }">✓</span>
          </div>
          <div class="error-text" v-if="emailError">{{ emailError }}</div>
          <div class="account-field-tip" v-else>邮箱将作为登录账号，不区分大小写</div>
        </div>

        <!-- 密码输入 -->
        <div class="input-group" :class="{ error: passwordError }">
          <div class="input-label">密码</div>
          <div class="input-row" :class="{ focused: passwordFocused }">
            <input 
              class="input-field" 
              :type="showPassword ? 'text' : 'password'" 
              v-model="password" 
              placeholder="请输入密码（至少6位）"
              maxlength="128"
              autocomplete="new-password"
              @focus="onPasswordFocus"
              @blur="onPasswordBlur"
              @input="onPasswordInput"
            />
            <span class="password-toggle" @click="showPassword = !showPassword">
              <AppIcon :name="showPassword ? 'eye' : 'eye-off'" class="password-toggle" />
            </span>
          </div>
          <div class="error-text" v-if="passwordError">{{ passwordError }}</div>
        </div>
        <!-- 确认密码 -->
        <div class="input-group" :class="{ error: confirmPasswordError }">
          <div class="input-label">确认密码</div>
          <div class="input-row" :class="{ focused: confirmPasswordFocused }">
            <input
              class="input-field"
              :type="showConfirmPassword ? 'text' : 'password'"
              v-model="confirmPassword"
              placeholder="请再次输入密码"
              maxlength="128"
              autocomplete="new-password"
              @focus="onConfirmPasswordFocus"
              @blur="onConfirmPasswordBlur"
              @input="onConfirmPasswordInput"
            />
            <span class="password-toggle" @click="showConfirmPassword = !showConfirmPassword">
              <AppIcon :name="showConfirmPassword ? 'eye' : 'eye-off'" class="password-toggle" />
            </span>
          </div>
          <div class="error-text" v-if="confirmPasswordError">{{ confirmPasswordError }}</div>
        </div>

        <!-- 昵称输入 -->
        <div class="input-group" :class="{ error: nicknameError }">
          <div class="input-label">昵称</div>
          <div class="input-row" :class="{ focused: nicknameFocused }">
            <input 
              class="input-field" 
              type="text" 
              v-model="nickname" 
              placeholder="请输入您的昵称"
              maxlength="20"
              @focus="onNicknameFocus"
              @blur="onNicknameBlur"
              @input="onNicknameInput"
            />
            <span class="input-icon" :class="{ valid: nicknameValid }">✓</span>
          </div>
          <div class="error-text" v-if="nicknameError">{{ nicknameError }}</div>
        </div>

        <!-- 协议 -->
        <div class="agreement" :class="{ error: agreementError }">
          <div 
            class="agreement-check" 
            :class="{ checked: agreed, bounce: agreementBounce }"
            @click="toggleAgreement"
          >
            <span v-if="agreed">✓</span>
          </div>
          <span class="agreement-text">
            同意并阅读<span class="agreement-link" @click.stop="showAgreement">《用户协议》</span>
            和<span class="agreement-link" @click.stop="showPrivacy">《隐私政策》</span>
          </span>
        </div>
        <div class="error-text agreement-error" v-if="agreementError">{{ agreementError }}</div>

        <!-- 注册按钮 -->
        <div 
          class="register-btn" 
          :class="{ loading: isLoading, disabled: !canRegister }"
          @click="handleRegister"
        >
          <span v-if="!isLoading">注册</span>
          <span v-else class="loading-text">
            <span class="spinner"></span>
            注册中...
          </span>
        </div>

        <!-- 登录链接 -->
        <div class="login-link">
          已有账号？<span class="link-text" @click="goToLogin">立即登录</span>
        </div>
      </div>

      <!-- 全局错误提示 -->
      <Transition name="toast">
        <div v-if="globalError" class="global-error">
          <span class="error-icon">⚠️</span>
          {{ globalError }}
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { toastSuccess, toastError } from '../../utils/toast'
import { navigateTo, switchTab, redirectTo } from '../../utils/router'
import { showLoading, hideLoading } from '../../utils/ui'
import { useAuth } from '../../store'
import { authService } from '../../services/authService'
import { getAndClearLoginRedirect } from '../../utils/auth'
import { isValidEmail, normalizeAccount } from '../../utils/account'
import AppIcon from '../../components/AppIcon.vue'

const { setUser } = useAuth()


// 表单数据
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const nickname = ref('')
const agreed = ref(false)

// UI状态
const isLoading = ref(false)
const isShaking = ref(false)
const agreementBounce = ref(false)

// 聚焦状态
const emailFocused = ref(false)
const passwordFocused = ref(false)
const confirmPasswordFocused = ref(false)
const nicknameFocused = ref(false)

// 错误状态
const emailError = ref('')
const passwordError = ref('')
const confirmPasswordError = ref('')
const nicknameError = ref('')
const agreementError = ref('')
const globalError = ref('')

let shakeTimer: number | null = null
let globalErrorTimer: number | null = null

// 清理定时器
onUnmounted(() => {
  if (shakeTimer) clearTimeout(shakeTimer)
  if (globalErrorTimer) clearTimeout(globalErrorTimer)
})

// 验证状态
const emailValid = computed(() => isValidEmail(email.value))
const passwordValid = computed(() => password.value.length >= 6 && password.value.length <= 128)
const confirmPasswordValid = computed(() => confirmPassword.value.length > 0 && confirmPassword.value === password.value)
const nicknameValid = computed(() => nickname.value.trim().length >= 2)
const canRegister = computed(() => emailValid.value && passwordValid.value && confirmPasswordValid.value && nicknameValid.value && agreed.value && !isLoading.value)

// 聚焦/失焦处理
const onEmailFocus = () => { emailFocused.value = true }
const onEmailBlur = () => {
  emailFocused.value = false
  validateEmail()
}
const onEmailInput = () => {
  if (emailError.value) emailError.value = ''
}
const onPasswordFocus = () => { passwordFocused.value = true }
const onPasswordBlur = () => { 
  passwordFocused.value = false
  validatePassword()
}
const onConfirmPasswordFocus = () => { confirmPasswordFocused.value = true }
const onConfirmPasswordBlur = () => {
  confirmPasswordFocused.value = false
  validateConfirmPassword()
}
const onNicknameFocus = () => { nicknameFocused.value = true }
const onNicknameBlur = () => { 
  nicknameFocused.value = false
  validateNickname()
}

// 输入处理
const onPasswordInput = () => {
  if (passwordError.value) passwordError.value = ''
  if (confirmPasswordError.value) confirmPasswordError.value = ''
}

const onConfirmPasswordInput = () => {
  if (confirmPasswordError.value) confirmPasswordError.value = ''
}

const onNicknameInput = () => {
  if (nicknameError.value) nicknameError.value = ''
}

// 验证
const validateEmail = () => {
  if (!email.value.trim()) {
    emailError.value = '请输入邮箱'
    return false
  }
  if (!isValidEmail(email.value)) {
    emailError.value = '邮箱格式不正确'
    return false
  }
  email.value = normalizeAccount(email.value)
  emailError.value = ''
  return true
}

const validatePassword = () => {
  if (!password.value) {
    passwordError.value = '请输入密码'
    return false
  }
  if (password.value.length < 6 || password.value.length > 128) {
    passwordError.value = '密码长度需为6-128位'
    return false
  }
  passwordError.value = ''
  return true
}

const validateConfirmPassword = () => {
  if (!confirmPassword.value) {
    confirmPasswordError.value = '请再次输入密码'
    return false
  }
  if (confirmPassword.value !== password.value) {
    confirmPasswordError.value = '两次输入的密码不一致'
    return false
  }
  confirmPasswordError.value = ''
  return true
}

const validateNickname = () => {
  if (!nickname.value.trim()) {
    nicknameError.value = '请输入昵称'
    return false
  }
  if (nickname.value.trim().length < 2) {
    nicknameError.value = '昵称至少2个字符'
    return false
  }
  nicknameError.value = ''
  return true
}

// 触发shake动画
const triggerShake = () => {
  isShaking.value = true
  if (shakeTimer) clearTimeout(shakeTimer)
  shakeTimer = window.setTimeout(() => {
    isShaking.value = false
  }, 500)
}

// 显示全局错误
const showGlobalError = (message: string) => {
  globalError.value = message
  if (globalErrorTimer) clearTimeout(globalErrorTimer)
  globalErrorTimer = window.setTimeout(() => {
    globalError.value = ''
  }, 3000)
}

// 切换协议
const toggleAgreement = () => {
  agreed.value = !agreed.value
  if (agreed.value) {
    agreementError.value = ''
    // 添加点击反馈动画
    agreementBounce.value = true
    setTimeout(() => {
      agreementBounce.value = false
    }, 300)
  }
}

// 跳转到登录
const goToLogin = () => {
  navigateTo('/pages/login/index')
}

// 处理注册
const handleRegister = async () => {
  // 清除之前的错误
  passwordError.value = ''
  confirmPasswordError.value = ''
  nicknameError.value = ''
  agreementError.value = ''
  
  // 验证所有字段
  const valid = validateEmail() && validatePassword() && validateConfirmPassword() && validateNickname()
  if (!valid) {
    triggerShake()
    return
  }
  
  if (!agreed.value) {
    agreementError.value = '请先同意用户协议'
    triggerShake()
    return
  }
  
  try {
    isLoading.value = true
    showLoading('注册中...')
    
    const payload: any = {
      email: normalizeAccount(email.value),
      password: password.value,
      confirmPassword: confirmPassword.value,
      nickname: nickname.value.trim()
    }
    const result: any = await authService.register(payload)
    setUser(result.user, result.token, result.userData)
    
    hideLoading()
    toastSuccess('注册成功')
    
    // 注册成功后，检查是否有重定向路径
    setTimeout(() => {
      const redirectPath = getAndClearLoginRedirect()
      if (redirectPath) {
        redirectTo(redirectPath)
      } else {
        switchTab('/pages/index/index')
      }
    }, 800)
  } catch (error: any) {
    hideLoading()
    isLoading.value = false
    const errMsg = error?.message || '注册失败，请重试'
    showGlobalError(errMsg)
    console.error('Register error:', error)
  }
}

const showAgreement = () => {
  navigateTo('/pages/agreement/index')
}

const showPrivacy = () => {
  navigateTo('/pages/privacy-policy/index')
}
</script>

<style scoped>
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
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.5;
  color: #9a7e6d;
}
.page {
  min-height: 100vh;
  background: var(--color-primary-gradient-soft);
}

.register-container {
  padding: var(--spacing-lg);
  padding-top: 60px;
  max-width: 400px;
  margin: 0 auto;
}

/* Logo区域 */
.logo-section {
  text-align: center;
  margin-bottom: var(--spacing-2xl);
  animation: fadeInDown var(--transition-slow) ease-out;
}

.logo {
  width: 88px;
  height: 88px;
  background: var(--color-primary-gradient);
  border-radius: var(--radius-xl);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto var(--spacing-md);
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
  font-size: 44px;
  position: relative;
  z-index: 1;
}

.app-name {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  display: block;
  margin-bottom: var(--spacing-xs);
  letter-spacing: -0.02em;
}

.app-slogan {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}

/* 表单区域 */
.form-section {
  background: var(--color-bg-secondary);
  border-radius: var(--radius-xl);
  padding: var(--spacing-xl);
  box-shadow: var(--shadow-lg);
  animation: fadeInUp var(--transition-slow) ease-out 0.1s both;
  position: relative;
  border: 1px solid rgba(0, 0, 0, 0.02);
}

.form-section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.8), transparent);
  opacity: 0;
  transition: opacity var(--transition-normal);
}

.form-section:hover::before {
  opacity: 1;
}

/* Shake动画 */
.form-section.shake {
  animation: shake 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97);
}

/* 输入组 */
.input-group {
  margin-bottom: var(--spacing-lg);
  transition: transform var(--transition-fast);
}

.input-group.error {
  animation: inputShake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97);
}

.input-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-sm);
  font-weight: var(--font-weight-medium);
}

.input-row {
  display: flex;
  align-items: center;
  background: var(--color-bg-tertiary);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  border: 2px solid transparent;
  transition: all var(--transition-smooth);
}

.input-row.focused {
  border-color: var(--color-primary);
  background: var(--color-bg-secondary);
  box-shadow: 0 0 0 4px var(--color-primary-soft), var(--shadow-sm);
}

.input-field {
  flex: 1;
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
  border: none;
  background: transparent;
  outline: none;
}

.select-field {
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 8.5L2 4.5h8z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  padding-right: 30px;
}

.input-field::placeholder {
  color: var(--color-text-placeholder);
}

.input-icon {
  width: 20px;
  height: 20px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: white;
  background: var(--color-text-muted);
  opacity: 0;
  transform: scale(0);
  transition: all var(--transition-smooth);
}

.input-icon.valid {
  opacity: 1;
  transform: scale(1);
  background: var(--color-success);
  animation: iconPop 0.3s var(--transition-spring);
}

.password-toggle {
  cursor: pointer;
  padding: 4px;
  font-size: 16px;
  opacity: 0.6;
  transition: opacity var(--transition-fast);
}

.password-toggle:hover {
  opacity: 1;
}

/* 错误文本 */
.error-text {
  font-size: var(--font-size-xs);
  color: var(--color-error);
  margin-top: var(--spacing-xs);
  opacity: 0;
  transform: translateY(-5px);
  transition: all var(--transition-normal);
}

.input-group.error .error-text,
.agreement-error {
  opacity: 1;
  transform: translateY(0);
}

/* 协议 */
.agreement {
  display: flex;
  align-items: flex-start;
  margin-bottom: var(--spacing-sm);
  cursor: pointer;
}

.agreement.error {
  margin-bottom: 0;
}

.agreement-check {
  width: 20px;
  height: 20px;
  border: 2px solid var(--color-border-medium);
  border-radius: var(--radius-sm);
  margin-right: var(--spacing-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: white;
  flex-shrink: 0;
  margin-top: 1px;
  cursor: pointer;
  transition: all var(--transition-smooth);
}

.agreement-check.checked {
  background: var(--color-primary-gradient);
  border-color: var(--color-primary);
  transform: scale(1);
}

.agreement-check.bounce {
  animation: checkBounce 0.3s var(--transition-spring);
}

.agreement-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  line-height: 1.6;
}

.agreement-link {
  color: var(--color-primary);
  cursor: pointer;
  transition: color var(--transition-fast);
  font-weight: var(--font-weight-medium);
}

.agreement-link:hover {
  color: var(--color-primary-dark);
}

.agreement-error {
  margin-top: var(--spacing-xs);
}

/* 注册按钮 */
.register-btn {
  background: var(--color-primary-gradient);
  color: white;
  padding: var(--spacing-md);
  border-radius: var(--radius-md);
  text-align: center;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  margin-top: var(--spacing-lg);
  cursor: pointer;
  transition: all var(--transition-smooth);
  position: relative;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(255, 107, 53, 0.3);
}

.register-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.25), transparent);
  transition: left var(--transition-slow);
}

.register-btn:hover:not(.disabled):not(.loading)::before {
  left: 100%;
}

.register-btn:hover:not(.disabled):not(.loading) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 107, 53, 0.4);
}

.register-btn:active:not(.disabled):not(.loading) {
  transform: translateY(0) scale(0.98);
  box-shadow: 0 2px 6px rgba(255, 107, 53, 0.25);
}

.register-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: var(--color-text-muted);
  box-shadow: none;
}

.register-btn.loading {
  pointer-events: none;
}

.loading-text {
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

/* 登录链接 */
.login-link {
  text-align: center;
  margin-top: var(--spacing-lg);
  padding-top: var(--spacing-md);
  border-top: 1px solid var(--color-border-light);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.link-text {
  color: var(--color-primary);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  margin-left: 4px;
  transition: color var(--transition-smooth);
}

.link-text:hover {
  color: var(--color-primary-dark);
}

/* 全局错误提示 */
.global-error {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--color-error);
  color: white;
  padding: 12px 24px;
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: var(--shadow-xl);
  z-index: 10000;
  max-width: 90%;
}

.error-icon {
  font-size: 16px;
}

/* Toast过渡动画 */
.toast-enter-active,
.toast-leave-active {
  transition: all var(--transition-smooth);
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(-20px);
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-10px);
}

/* 动画 */
@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  10%, 30%, 50%, 70%, 90% { transform: translateX(-6px); }
  20%, 40%, 60%, 80% { transform: translateX(6px); }
}

@keyframes inputShake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}

@keyframes checkBounce {
  0% { transform: scale(1); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@keyframes shimmer {
  0% { left: -100%; }
  100% { left: 100%; }
}

@keyframes iconPop {
  0% { transform: scale(0); }
  50% { transform: scale(1.25); }
  100% { transform: scale(1); }
}

/* 响应式布局 */
@media (max-width: 480px) {
  .register-container {
    padding-top: 40px;
  }
  
  .logo {
    width: 72px;
    height: 72px;
    border-radius: var(--radius-lg);
  }
  
  .logo-emoji {
    font-size: 36px;
  }
  
  .app-name {
    font-size: 24px;
  }
  
  .form-section {
    padding: var(--spacing-lg);
  }
}
</style>
