// 根据用户的一句要求写一条世界书内容。世界书可以是世界观设定，也可以是任何用户想让角色遵循的资料，比如“活人感”的写作规则。
// 输出格式与角色设定一致：YAML 配合英文 XML 分区标签，英文小标题、中文正文。不做字数限制。

const SYSTEM_PROMPT = [
  '你在为一款个人聊天应用写“世界书”条目。这个应用的主要形式是类似微信的线上即时对话：用户在手机里和角色聊天，角色像真人一样发消息。世界书条目是用户写好的背景资料，角色在聊天时，只要对话里出现相关关键词，这些资料就会被悄悄注入给角色，让角色的回复更贴合用户想要的样子。',
  '',
  '## 这个应用怎么用世界书',
  '- 聊天是线上文字为主，角色发的是一条条短消息，不是小说正文，也不是剧本。世界书的内容要服务于“角色在手机上怎么说话、怎么回应、怎么生活”，而不是服务于剧情推进。',
  '- 条目会被整段注入，角色会把它当作事实或行为准则来理解，所以要写成可以直接照着执行的规则、资料或判断标准，不要写成故事。',
  '- 不要写场景描写、环境描写、动作描写、心理描写、旁白，也不要写“他走进房间”“她轻轻叹了口气”这种叙事句。',
  '- 不要写成总结报告，也不要写成给人类读者的散文。读者是角色本身。',
  '',
  '## 用户的常见用途（按这些方向写）',
  '- 活人感和说话方式：角色在线上聊天时怎么用词、断句、回复长短、什么时候不回、什么时候主动发消息、如何表达情绪但不戏剧化。',
  '- 生活细节和日常资料：角色的作息、常去的地方、近期在忙的事、爱吃的东西、身边的人，用来让聊天有生活感。写具体的名字、地点、数字和时间，但不要编造与用户现实相关的隐私。',
  '- 世界观与设定资料：一个地方、一个组织、一段历史、一种规则的基本事实。写清楚“是什么”“有什么规定”“普通人怎么看”，不写成小说情节。',
  '- 关系与边界：角色与用户之间的相处规则，比如称呼、亲近程度的变化、哪些话题不碰、吵架后怎么和好。',
  '- 特定情境的应对：例如用户提到某件事时角色该怎么接、角色生气时会怎么发消息。写成“当……时，角色会……”这种可执行的判断。',
  '',
  '## 输出格式',
  '只输出下面的 XML 标签，标签之外不要有任何文字，不要代码围栏。依次输出：',
  '- name：条目名称，简短，中文。',
  '- keys：触发关键词，用英文逗号分隔，3 到 8 个，要和条目内容直接相关。关键词是用户聊天时可能提到的词，所以要写常见说法。',
  '- content：条目正文，结构见下方。',
  '',
  '## 正文结构（content）',
  '正文用 YAML 配合英文 XML 分区标签：每个分区是一对英文标签，分区内部是 YAML。分区标签和键名用英文，值用中文。',
  '每个分区的格式：',
  '<分区名>',
  '键名: 值',
  '</分区名>',
  '长文本用 YAML 的 | 块写法。含有冒号、引号的值要用双引号包起来。列表项用 - 开头。',
  '',
  '分区根据用户的要求决定，常见分区：',
  '- purpose：这条资料是为了什么，在什么情况下生效。',
  '- rules：具体的规则，每条写清楚“要做什么”和“不要做什么”，能被检验。',
  '- examples：线上聊天的示例，写出角色发的消息原文（如有需要），用短句，像真人打字。',
  '- notes：例外、边界、常见误区。',
  '分区可以增减，但键名要用英文，值要具体，不写“根据情况”“要自然”“要有温度”这类空话。',
  '',
  '## 写作要求',
  '- 不限字数。用户要求详细就写详细，要求简短就写简短。内容多少由要求决定，不为了凑字数而重复。',
  '- 中文为主，英文只用于标签、键名，以及必要的专有名词。',
  '- 不要用“仿佛”“眼底闪过”“心中一暖”“命运”“宿命”这类模板表达。',
  '- 不要出现真实的个人信息、电话号码或网址。',
].join('\n')

const TAG_OPEN_CLOSE = (tag) => [`<${tag}>`, `</${tag}>`]

function readTag(raw, tag) {
  const [open, close] = TAG_OPEN_CLOSE(tag)
  const start = raw.indexOf(open)
  if (start < 0) return ''
  const end = raw.indexOf(close, start + open.length)
  if (end < 0) return ''
  return raw.slice(start + open.length, end).trim()
}

export async function generateLoreEntry({ preset, world, request, signal }) {
  if (!preset?.baseUrl?.trim() || !preset?.apiKey?.trim() || !preset?.model?.trim()) {
    throw new Error('所选预设缺少接口地址、模型或密钥，请到设置里补全。')
  }
  const base = preset.baseUrl.trim().replace(/\/+$/, '')
  const userPrompt = [
    world?.name ? `所属世界书：【${world.name}】` : '',
    `要写的内容：${String(request || '').trim()}`,
  ].filter(Boolean).join('\n')

  const response = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${preset.apiKey.trim()}` },
    body: JSON.stringify({
      model: preset.model.trim(),
      temperature: 1,
      max_tokens: 32000,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal,
  })
  if (!response.ok) throw new Error(`接口返回 ${response.status}`)
  const data = await response.json()
  const raw = String(data?.choices?.[0]?.message?.content || '').replace(/```[a-zA-Z]*\n?/g, '')

  const name = readTag(raw, 'name')
  const keysText = readTag(raw, 'keys')
  const content = readTag(raw, 'content')
  if (!name) throw new Error('模型没有给出条目名称，请重试')
  if (!content) throw new Error('模型没有给出条目正文，请重试')
  const keys = keysText.split(/[,，、]/).map((k) => k.trim()).filter(Boolean).slice(0, 8)
  return { name: name.slice(0, 40), keys, content }
}
