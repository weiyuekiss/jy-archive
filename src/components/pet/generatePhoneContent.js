// 让模型根据角色设定生成手机：开机密码 + 各应用内容
// 返回 { passcode: '1234', items: [...] }
// 提示词来自聊天默认预设（查手机条目），内置版本仅在预设里没有对应条目时作为回退。
import { PHONE_FORMAT_ENTRY_ID, PHONE_TYPE_ENTRY_PREFIX, PHONE_FORMAT_CONTENT, PHONE_TYPE_COMMON, PHONE_TYPE_RULES } from '@/stores/phonePrompts'

const VALID_TYPES = ['photos', 'notes', 'messages', 'mails', 'music', 'calls', 'browser', 'events', 'books', 'bills', 'wallet']
// 这些类型没有正文，允许 text 为空（账单的备注、资产的说明都可以没有）
const NO_TEXT_TYPES = ['bills', 'wallet']

// 去掉代码围栏，并截取第一个 { 到最后一个 } 之间的内容
function stripToJsonText(raw) {
  const cleaned = raw.replace(/```(?:json)?/gi, '')
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start < 0 || end <= start) return ''
  return cleaned.slice(start, end + 1)
}

// 从字符串 s 中，按括号配对切出 "key": [ ... ] 数组里的每一个完整对象
function extractObjects(s) {
  const objects = []
  let depth = 0
  let inString = false
  let escaped = false
  let startIdx = -1
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') inString = true
    else if (ch === '{') {
      if (depth === 0) startIdx = i
      depth += 1
    } else if (ch === '}' && depth > 0) {
      depth -= 1
      if (depth === 0 && startIdx >= 0) {
        objects.push(s.slice(startIdx, i + 1))
        startIdx = -1
      }
    }
  }
  return objects
}

// 容错解析：先直接解析；失败则去掉多余逗号再试；仍失败则逐个提取完整对象
function tolerantParse(raw) {
  const jsonText = stripToJsonText(raw)
  if (!jsonText) return null
  try {
    return JSON.parse(jsonText)
  } catch {
    // 去掉对象和数组结尾多余的逗号，如 ,} 或 ,]
    try {
      return JSON.parse(jsonText.replace(/,\s*([}\]])/g, '$1'))
    } catch {
      // 逐个提取 items 里能解析的对象，保住能用的部分
      const passcodeMatch = jsonText.match(/"passcode"\s*:\s*"?(\d{4})"?/)
      const items = []
      for (const chunk of extractObjects(jsonText)) {
        try {
          const obj = JSON.parse(chunk.replace(/,\s*([}\]])/g, '$1'))
          if (obj && typeof obj === 'object' && 'type' in obj && 'text' in obj) items.push(obj)
        } catch {
          // 单个对象坏了就跳过，不影响其他对象
        }
      }
      return { passcode: passcodeMatch ? passcodeMatch[1] : '', items }
    }
  }
}

// 给错误挂上模型的原始输出，弹窗里可以复制给开发者排查
function attachRaw(error, raw) {
  error.raw = String(raw || '')
  return error
}

// 书架的书摘：每条保留章节、原文摘录和评语，没有原文的丢弃
function normalizeExcerpts(list) {
  if (!Array.isArray(list)) return []
  return list.slice(0, 6).map((e) => {
    if (!e || typeof e !== 'object') return null
    const quote = String(e.quote ?? e.text ?? '').trim().slice(0, 300)
    if (!quote) return null
    return {
      chapter: String(e.chapter || '').slice(0, 30),
      quote,
      comment: String(e.comment ?? e.thought ?? '').trim().slice(0, 300)
    }
  }).filter(Boolean)
}

export function parsePhoneContent(text) {
  const raw = String(text || '')
  const data = tolerantParse(raw)
  if (!data) throw attachRaw(new Error('模型没有返回可用的内容'), raw)

  // 密码不再在解析时强制校验：刷新微信不需要密码，首次生成的校验放到调用方
  const rawPasscode = String(data?.passcode ?? '').trim()
  const passcode = /^\d{4}$/.test(rawPasscode) ? rawPasscode : ''

  const list = Array.isArray(data?.items) ? data.items : []
  // 兼容常见的字段名和类型变体：content/message 代替 text，wechat/chat 代替 messages
  const TYPE_ALIASES = { wechat: 'messages', chat: 'messages', message: 'messages', email: 'mails', mail: 'mails', photo: 'photos', note: 'notes', song: 'music', call: 'calls', phone: 'calls', recent: 'calls', browse: 'browser', web: 'browser', history: 'browser', safari: 'browser', event: 'events', schedule: 'events', calendar: 'events', appointment: 'events', book: 'books', reading: 'books', shelf: 'books', library: 'books', bill: 'bills', transaction: 'bills', balance: 'wallet', huabei: 'wallet', credit: 'wallet', asset: 'wallet', account: 'wallet' }
  const normalized = list.map((item) => {
    if (!item || typeof item !== 'object') return null
    const rawType = String(item.type || '').toLowerCase()
    const type = TYPE_ALIASES[rawType] || rawType
    // 通话记录没有正文，用联系人名字代替，避免被下面的「text 不能为空」过滤掉
    const fallbackText = ['calls', 'events', 'books'].includes(type) ? String(item.title || '') : ''
    const text = item.text ?? item.content ?? item.message ?? item.body ?? fallbackText
    return { ...item, type, text: typeof text === 'string' ? text : String(text) }
  }).filter(Boolean)
  // 诊断：被丢弃的条目记到控制台，便于排查
  const dropped = normalized.filter((item) => !(VALID_TYPES.includes(item.type) && item.text.trim()))
  const items = normalized
    .filter((item) => VALID_TYPES.includes(item.type) && (item.text.trim() || NO_TEXT_TYPES.includes(item.type)))
    .slice(0, 60)
    .map((item) => ({
      type: item.type,
      title: String(item.title || '').slice(0, 40),
      sub: String(item.sub || '').slice(0, 40),
      text: String(item.text).slice(0, 600),
      time: String(item.time || '').slice(0, 30),
      from: item.from === 'me' ? 'me' : 'them',
      chatType: item.chatType === 'group' ? 'group' : 'private',
      sender: String(item.sender || '').slice(0, 20),
      unread: item.unread === true,
      important: item.important === true,
      pinned: item.pinned === true,
      album: String(item.album || '').slice(0, 40),
      playlist: String(item.playlist || '').slice(0, 20),
      direction: ['in', 'out', 'missed'].includes(item.direction) ? item.direction : (item.type === 'bills' ? 'out' : 'in'),
      duration: String(item.duration || '').slice(0, 20),
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(item.date || '')) ? String(item.date) : '',
      calendar: String(item.calendar || '').slice(0, 12),
      progress: Math.min(100, Math.max(0, Math.round(Number(item.progress) || 0))),
      finished: item.finished === true,
      excerpts: normalizeExcerpts(item.excerpts),
      amount: String(item.amount ?? '').slice(0, 20),
      kind: item.kind === 'credit' ? 'credit' : 'balance',
      limit: String(item.limit ?? '').slice(0, 20),
      due: String(item.due ?? '').slice(0, 20)
    }))
  if (!items.length) throw attachRaw(new Error('模型没有生成有效内容，请重试'), raw)
  return { passcode, items }
}

// 今天的日期（本机时间），给模型做日程和日期的参照
function pad2(n) {
  return String(n).padStart(2, '0')
}
function todayText() {
  const d = new Date()
  const week = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}（星期${week}）`
}

// 查手机请求的系统消息：聊天默认预设中启用的通用条目（跳过聊天专用、查手机和 api- 条目）在前，
// 然后是查手机格式（全量生成）或本次应用的规则（单应用刷新）。
// 没有对应的预设条目时回退到内置提示词，所以旧预设也能用。
export function buildPhoneSystemMessages({ presetEntries = [], onlyType = '' }) {
  const general = presetEntries
    .filter((entry) => entry?.enabled && entry.content?.trim() && entry.scope !== 'chat' && entry.scope !== 'phone' && !String(entry.id || '').startsWith('api-'))
    .map((entry) => entry.content.trim())
  const format = presetEntries.find((entry) => entry?.id === PHONE_FORMAT_ENTRY_ID && entry.enabled)?.content || PHONE_FORMAT_CONTENT
  const typeEntry = onlyType ? presetEntries.find((entry) => entry?.id === `${PHONE_TYPE_ENTRY_PREFIX}${onlyType}` && entry.enabled) : null
  const typeRule = onlyType ? (typeEntry?.content || PHONE_TYPE_RULES[onlyType]) : ''
  const specific = onlyType && typeRule ? `${typeRule}\n${PHONE_TYPE_COMMON}` : format
  return [...general, specific].join('\n\n')
}

export async function generatePhoneContent({ preset, character, signal, onlyType = '', chatContext = '', userName = '', presetEntries = [] }) {
  if (!preset?.baseUrl?.trim() || !preset?.apiKey?.trim() || !preset?.model?.trim()) {
    throw new Error('所选预设缺少接口地址、模型或密钥，请到设置里补全。')
  }
  const base = preset.baseUrl.trim().replace(/\/+$/, '')
  const userPrompt = [
    ...(userName ? [`用户的名字是「${userName}」。手机里提到用户时用这个名字，不要写成「用户」或「你」，也不要编造别的名字。`] : []),
    ...(chatContext ? [`最近和用户的聊天（最近约 ${chatContext.split('\n').length} 句，手机内容要和其中的事情有关联，但不要照抄对话）：\n${chatContext}`] : []),
    '角色信息：',
    `姓名：${character.name || '未填'}`,
    `性别：${character.gender || '未填'}`,
    `年龄：${character.age || '未填'}`,
    `职业：${character.occupation || '未填'}`,
    `设定：${character.details || '未填'}`,
    '请为他设计手机和开机密码。',
    `今天的日期：${todayText()}`
  ].join('\n')

  const response = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${preset.apiKey.trim()}` },
    body: JSON.stringify({
      model: preset.model.trim(),
      temperature: 0.9,
      max_tokens: 32000,
      messages: [
        { role: 'system', content: buildPhoneSystemMessages({ presetEntries, onlyType }) },
        { role: 'user', content: userPrompt }
      ]
    }),
    signal
  })
  if (!response.ok) throw new Error(`接口返回 ${response.status}`)
  const data = await response.json()
  return parsePhoneContent(data?.choices?.[0]?.message?.content)
}
