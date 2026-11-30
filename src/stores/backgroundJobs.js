// 后台生成任务：点击生成后任务在后台进行，界面可以关闭。完成或失败时通过 backgroundNotice 弹窗提示，
// 弹窗由 App.vue 全局挂载，所以任何页面都能收到。任务的 AbortController 不放进响应式对象。
import { reactive, ref } from 'vue'

export const backgroundJobs = reactive({})
export const backgroundNotice = ref(null)

const controllers = new Map()

export function isJobRunning(key) {
  return Boolean(backgroundJobs[key])
}

export function cancelBackgroundJob(key) {
  controllers.get(key)?.abort()
}

export function closeBackgroundNotice() {
  backgroundNotice.value = null
}

function showNotice(next) {
  const prev = backgroundNotice.value
  if (!prev) {
    backgroundNotice.value = next
    return
  }
  // 弹窗一次只显示一条：若已有未关闭的通知，合并进去，避免后完成的覆盖先完成的
  backgroundNotice.value = {
    kind: prev.kind === 'error' || next.kind === 'error' ? 'error' : 'success',
    title: prev.title === next.title ? prev.title : '后台任务已完成',
    message: [prev.message, next.message].filter(Boolean).join('\n'),
    raw: [prev.raw, next.raw].filter(Boolean).join('\n\n'),
  }
}

// 启动一个后台任务。run(signal) 返回结果；成功时调用 onSuccess，失败时弹出错误。
// 同一个 key 正在运行时不重复启动。
export function startBackgroundJob({ key, label, run, onSuccess, successMessage }) {
  if (isJobRunning(key)) return false
  const controller = new AbortController()
  controllers.set(key, controller)
  backgroundJobs[key] = { label, startedAt: Date.now() }
  ;(async () => {
    try {
      const result = await run(controller.signal)
      if (controller.signal.aborted) return
      await onSuccess?.(result)
      showNotice({ kind: 'success', title: `${label}完成`, message: typeof successMessage === 'function' ? successMessage(result) : (successMessage || '已生成，可以在对应页面查看。') })
    } catch (error) {
      if (error?.name === 'AbortError') return
      showNotice({ kind: 'error', title: `${label}失败`, message: error?.message || '生成失败，请重试。', raw: error?.raw || '' })
    } finally {
      controllers.delete(key)
      delete backgroundJobs[key]
    }
  })()
  return true
}
