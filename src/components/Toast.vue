<template>
  <div class="toast-container" role="status" aria-live="polite" aria-atomic="false">
    <transition-group name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast"
        :class="[`toast-${toast.type}`]"
      >
        <span class="toast-icon" v-if="toast.icon" aria-hidden="true">{{ toast.icon }}</span>
        <span class="toast-message">{{ toast.message }}</span>
      </div>
    </transition-group>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

interface Toast {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
  icon?: string
  duration: number
}

const toasts = ref<Toast[]>([])
let toastIdCounter = 0

function show(message: string, type: 'success' | 'error' | 'info' = 'info', duration: number = 2500) {
  const id = ++toastIdCounter
  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ'
  }
  toasts.value.push({
    id,
    message,
    type,
    icon: icons[type],
    duration
  })
  
  setTimeout(() => {
    removeToast(id)
  }, duration)
}

function removeToast(id: number) {
  const index = toasts.value.findIndex(t => t.id === id)
  if (index !== -1) {
    toasts.value.splice(index, 1)
  }
}

const toastApi = {
  show,
  success: (msg: string) => show(msg, 'success'),
  error: (msg: string) => show(msg, 'error'),
  info: (msg: string) => show(msg, 'info')
}

onMounted(() => {
  (window as any).$toast = toastApi
})

onUnmounted(() => {
  delete (window as any).$toast
})

defineExpose(toastApi)
</script>

<style scoped>
.toast-container {
  position: fixed;
  top: calc(14px + env(safe-area-inset-top, 0px));
  left: 50%;
  transform: translateX(-50%);
  z-index: var(--zindex-toast);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: max-content;
  max-width: min(360px, calc(100vw - 32px));
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  width: auto;
  max-width: 100%;
  padding: 11px 16px 11px 12px;
  border: 1px solid rgba(255, 250, 240, 0.2);
  border-radius: 16px;
  background: #3D2C24;
  color: #FFF9F0;
  font-family: var(--font-family);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.45;
  letter-spacing: 0.01em;
  text-align: left;
  box-shadow: 0 14px 34px rgba(62, 38, 24, 0.26), 0 3px 10px rgba(62, 38, 24, 0.16);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  word-break: break-word;
  overflow-wrap: anywhere;
}

.toast-success {
  background: linear-gradient(135deg, #3F8169 0%, #2F6855 100%);
  box-shadow: 0 14px 34px rgba(39, 92, 72, 0.28), 0 3px 10px rgba(39, 92, 72, 0.16);
}

.toast-error {
  background: linear-gradient(135deg, #BB5D4B 0%, #974539 100%);
  box-shadow: 0 14px 34px rgba(132, 55, 43, 0.28), 0 3px 10px rgba(132, 55, 43, 0.16);
}

.toast-info {
  background: linear-gradient(135deg, #513B30 0%, #35251E 100%);
}

.toast-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 22px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(255, 249, 240, 0.17);
  color: #FFF9F0;
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
}

.toast-message {
  min-width: 0;
  max-width: none;
}

@media (min-width: 1024px) {
  .toast-container {
    top: calc(28px + env(safe-area-inset-top, 0px));
  }
}

.toast-enter-active {
  animation: toastIn var(--transition-bounce) var(--transition-ease-out);
}

.toast-leave-active {
  animation: toastOut var(--transition-duration) var(--transition-ease-in) forwards;
}

@keyframes toastIn {
  0% {
    opacity: 0;
    transform: translateY(-12px) scale(0.96);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes toastOut {
  0% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  100% {
    opacity: 0;
    transform: translateY(-8px) scale(0.97);
  }
}
</style>
