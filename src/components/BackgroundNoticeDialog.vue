<script setup>
// 后台生成任务完成或失败时的全局弹窗，数据来自 stores/backgroundJobs 的 backgroundNotice
import { backgroundNotice, closeBackgroundNotice } from '@/stores/backgroundJobs'
</script>

<template>
  <div v-if="backgroundNotice" class="bn-backdrop" @click.self="closeBackgroundNotice">
    <section class="bn-card" role="alertdialog" aria-modal="true" aria-labelledby="bn-title">
      <h2 id="bn-title" :class="{ 'is-error': backgroundNotice.kind === 'error' }">{{ backgroundNotice.title }}</h2>
      <p class="bn-message">{{ backgroundNotice.message }}</p>
      <pre v-if="backgroundNotice.raw" class="bn-raw">{{ backgroundNotice.raw }}</pre>
      <div class="bn-actions">
        <button type="button" class="bn-btn bn-primary" @click="closeBackgroundNotice">知道了</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.bn-backdrop { position: fixed; inset: 0; z-index: 400; display: grid; place-items: center; padding: 20px; box-sizing: border-box; background: rgba(0, 0, 0, .45); }
.bn-card { width: min(100%, 340px); max-height: calc(100dvh - 40px); overflow: auto; box-sizing: border-box; padding: 22px; border-radius: 18px; background: #f7f8fa; color: #3c3c43; font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif; }
.bn-card h2 { margin: 0 0 8px; font-size: 17px; font-weight: 600; }
.bn-card h2.is-error { color: #d70015; }
.bn-message { margin: 0 0 12px; font-size: 14px; line-height: 1.6; white-space: pre-wrap; }
.bn-raw { max-height: 180px; overflow: auto; margin: 0 0 12px; padding: 10px; border-radius: 10px; background: #fff; font: 12px/1.6 ui-monospace, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
.bn-actions { display: flex; justify-content: flex-end; }
.bn-btn { min-width: 88px; min-height: 40px; border: 0; border-radius: 12px; font: inherit; font-size: 14px; cursor: pointer; }
.bn-primary { background: #34c759; color: #fff; font-weight: 600; }
</style>
