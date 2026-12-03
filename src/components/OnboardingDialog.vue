<script setup>
// 首次进入引导：问用户是新手还是老手。新手看 API 教程，老手直接开始。
// 点「我知道了，以后不再显示」后写入 localStorage，之后不再出现。
import { ref } from 'vue'
import { openApp } from '@/stores/desktop'
import { homeApps } from '@/apps'

const STORAGE_KEY = 'jyos_onboarding_dismissed_v1'
const emit = defineEmits(['done'])

const visible = ref(!localStorage.getItem(STORAGE_KEY))
const step = ref('ask') // ask | newbie | veteran
const tutorialPage = ref(0)

const tutorialPages = [
  {
    title: '第一步：什么是 API',
    body: [
      '芽团团机本身不带 AI 模型，聊天要靠你自己接入一个「API」。API 可以理解成一个按用量收费的 AI 接口：你把它的地址和密钥填进应用，聊天时应用就会把消息发给它，再把回复显示出来。',
      '你需要三样东西：',
      '1. Base URL：接口的网址，通常以 /v1 结尾，比如 https://某服务商/v1',
      '2. API Key：你的密钥，相当于密码，只能自己保管',
      '3. 模型名：要用的模型，比如 gpt-4o-mini、deepseek-chat 这类名字，具体以服务商列出的为准'
    ]
  },
  {
    title: '第二步：去哪里获取 API',
    body: [
      '常见方式有三种：',
      'A. 官方平台：直接去模型厂商的开放平台注册（如 OpenAI、DeepSeek、通义千问、智谱、月之暗面等）。注册后在「API Keys」或「密钥管理」页面新建一个密钥，复制保存。官方平台通常要绑定支付方式，按量扣费。',
      'B. 国内直连的服务商：不少厂商提供国内可直接访问的接口，注册、充值后即可拿到密钥，适合不方便访问海外网站的情况。',
      'C. 中转站：由第三方搭建的转发服务，把官方接口转成统一格式出售。价格有时更低，但质量和稳定性参差不齐，需要自己甄别。'
    ]
  },
  {
    title: '第三步：怎么找中转站',
    body: [
      '很多人会在小红书、贴吧、B 站、知乎、Telegram 群等社区找中转站。搜索关键词可以用「API 中转」「OpenAI 中转」「AI 中转站 教程」「Claude 中转」等。',
      '选择时注意：',
      '• 看评价和最近的发帖时间，越久、口碑越稳定越好',
      '• 先用少量余额测试，确认能正常对话再充值',
      '• 不要一次充很多，服务跑路的情况并不少见',
      '• 不要把密钥发给陌生人，不要在不可信的网站输入密钥',
      '• 中转站的 Base URL 和模型名以它提供的文档为准，不是所有中转站都兼容同一种格式'
    ]
  },
  {
    title: '第四步：在应用里配置',
    body: [
      '1. 点击桌面上的「设置」，进入「API 配置」',
      '2. 填入 Base URL（注意不要多写或漏写 /v1）',
      '3. 填入 API Key',
      '4. 填入模型名，可以点「拉取模型列表」从服务商获取可用模型，也可以手动输入',
      '5. 点击保存，然后到「聊天」里找芽团团发一句话试试',
      '如果没有回复，检查三件事：Key 是否复制完整、Base URL 是否正确、余额是否充足。'
    ]
  },
  {
    title: '第五步：常见问题',
    body: [
      '• 报错 401：密钥错误或已失效，重新复制一份',
      '• 报错 404：Base URL 或模型名不对，核对服务商文档',
      '• 报错 429 或 余额不足：充值或换一个模型',
      '• 请求超时：网络问题，可以换个服务商，或检查代理设置',
      '• 跨域（CORS）报错：部分接口不允许浏览器直接访问，换用支持浏览器访问的服务商或中转站',
      '• 你的密钥只保存在本机浏览器里，但每次聊天都会发送到你配置的服务商，请不要放入不该外泄的信息'
    ]
  },
  {
    title: '应用教程 · 创建角色',
    body: [
      '角色是聊天里的对象。创建方式：',
      '1. 在桌面打开「人物」应用',
      '2. 点击贴纸墙底部的「+」按钮（新建角色）',
      '3. 填写姓名、性别、职业、详细设定等信息，名字必填',
      '4. 保存后，角色会出现在贴纸墙上',
      '也可以点顶栏的「AI 写角色」，只写一句想法，让 AI 生成草稿，检查后再保存。'
    ]
  },
  {
    title: '应用教程 · 添加好友',
    body: [
      '角色要先成为好友，才会出现在聊天列表里：',
      '1. 打开「聊天」应用',
      '2. 点聊天列表右上角的「更多操作」，选择「添加好友」',
      '3. 输入人物名称搜索，找到后查看主页，点「添加好友」',
      '角色也可能主动发来「好友申请」，在聊天列表的「好友申请」里可以查看和处理。',
      '芽团团是内置角色，会默认出现在聊天列表里，不需要添加。'
    ]
  },
  {
    title: '应用教程 · 开始聊天',
    body: [
      '1. 在聊天列表里点一位好友，进入对话',
      '2. 输入框里打字后点发送',
      '3. 「联系人立刻回复」是开关，在「我」页里可以找到：',
      '   • 开启：发出消息后，对方立刻回复',
      '   • 关闭：可以连发多条消息，再点输入栏里的「接收联系人回复」按钮，对方才会回复',
      '如果发了消息没有回复，先看是不是这个开关关着，并点一下「接收联系人回复」。'
    ]
  }
]

function chooseVeteran() {
  step.value = 'veteran'
}
function chooseNewbie() {
  step.value = 'newbie'
  tutorialPage.value = 0
}
function nextTutorial() {
  if (tutorialPage.value < tutorialPages.length - 1) tutorialPage.value += 1
}
function prevTutorial() {
  if (tutorialPage.value > 0) tutorialPage.value -= 1
}
function goSettings() {
  const settings = homeApps.find((app) => app.id === 'settings')
  if (settings) openApp(settings)
  close()
}
function close() {
  visible.value = false
  emit('done')
}
function dismissForever() {
  localStorage.setItem(STORAGE_KEY, '1')
  close()
}
</script>

<template>
  <div v-if="visible" class="onb-backdrop" role="dialog" aria-modal="true" aria-labelledby="onb-title">
    <section class="onb-card">
      <template v-if="step === 'ask'">
        <h2 id="onb-title">欢迎来到畅聊的小天地</h2>
        <p class="onb-brand">【芽团团机】</p>
        <p class="onb-lead">在开始之前，问你一个问题：你是否了解如何接入 API？</p>
        <div class="onb-actions">
          <button type="button" class="onb-primary" @click="chooseNewbie">我是新手，想看教程</button>
          <button type="button" class="onb-secondary" @click="chooseVeteran">我玩过类似应用，直接开始</button>
        </div>
      </template>

      <template v-else-if="step === 'veteran'">
        <h2 id="onb-title">开始游玩吧</h2>
        <p class="onb-lead">如果还没配置 API，可以去「设置」里填写 Base URL、API Key 和模型名。</p>
        <div class="onb-actions">
          <button type="button" class="onb-primary" @click="goSettings">去设置 API</button>
          <button type="button" class="onb-secondary" @click="close">先逛逛</button>
        </div>
      </template>

      <template v-else>
        <h2 id="onb-title">{{ tutorialPages[tutorialPage].title }}</h2>
        <div class="onb-body">
          <p v-for="(line, i) in tutorialPages[tutorialPage].body" :key="i">{{ line }}</p>
        </div>
        <div class="onb-nav">
          <button type="button" class="onb-secondary" :disabled="tutorialPage === 0" @click="prevTutorial">上一页</button>
          <span class="onb-dots">{{ tutorialPage + 1 }} / {{ tutorialPages.length }}</span>
          <button v-if="tutorialPage < tutorialPages.length - 1" type="button" class="onb-primary" @click="nextTutorial">下一页</button>
          <button v-else type="button" class="onb-primary" @click="goSettings">去设置 API</button>
        </div>
        <button type="button" class="onb-close" @click="close">关闭教程</button>
      </template>

      <button type="button" class="onb-forever" @click="dismissForever">我知道了，以后不再显示</button>
    </section>
  </div>
</template>

<style scoped>
.onb-backdrop{position:fixed;inset:0;z-index:250;display:grid;place-items:center;padding:20px;background:#00000040;backdrop-filter:blur(4px)}
.onb-card{width:min(100%,380px);max-height:calc(100dvh - 40px);overflow:auto;box-sizing:border-box;padding:26px 22px 18px;border-radius:22px;background:#fff;color:#1c1c1e;box-shadow:0 12px 40px #0000001f}
.onb-card h2{margin:0 0 8px;font-size:19px;font-weight:700;text-align:center}
.onb-brand{margin:0 0 12px;text-align:center;color:#34c759;font-size:15px;font-weight:600}
.onb-lead{margin:0 0 20px;color:#3c3c43;font-size:14px;line-height:1.7;text-align:center}
.onb-body{display:grid;gap:10px;margin-bottom:16px;color:#3c3c43;font-size:14px;line-height:1.7}
.onb-body p{margin:0}
.onb-actions{display:grid;gap:10px}
.onb-primary,.onb-secondary{min-height:44px;border:0;border-radius:14px;font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.onb-primary{color:#fff;background:#34c759}
.onb-secondary{color:#34c759;background:#eaf8ef}
.onb-primary:disabled,.onb-secondary:disabled{opacity:.4;cursor:default}
.onb-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
.onb-nav .onb-primary,.onb-nav .onb-secondary{min-height:38px;padding:0 14px}
.onb-dots{color:#8e8e93;font-size:13px}
.onb-close{display:block;width:100%;min-height:36px;margin-bottom:6px;border:0;background:transparent;color:#8e8e93;font:inherit;font-size:13px;cursor:pointer}
.onb-forever{display:block;width:100%;margin-top:6px;border:0;background:transparent;color:#8e8e93;font:inherit;font-size:12px;text-decoration:underline;cursor:pointer}
</style>
