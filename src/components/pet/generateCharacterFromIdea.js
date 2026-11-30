// 根据用户的一句想法写一个完整的角色档案。
// 模型用 XML 标签输出各个字段；details 是设定正文，结构为 YAML 配合 XML 分区标签，中文为主，键名为英文。
// 生日和回复语言必须有值；年龄由代码根据生日计算，并同步写进设定正文，保证两者一致。

const MIN_DETAILS_CJK = 3000
const MAX_OUTPUT_TOKENS = 32000

// 模型常用的模板名，命中则要求重新生成
const BANNED_NAMES = new Set([
  '林深', '苏晚', '沈清', '顾言', '陆沉', '叶知秋', '江辞', '许知意', '宋砚', '裴烬',
  '谢辞', '秦既白', '季临渊', '温砚', '祁言', '陆野', '沈烬', '苏念', '林晚', '顾衍',
])

const SYSTEM_PROMPT = [
  '你是资深的中文网络小说与二次元角色设计师，擅长男主类角色：言情小说、乙女向作品、校园与都市向二次元作品里的男主，以及同类型的男性主角。',
  '你写的是可以直接用于角色扮演的完整档案。读起来要像人类 OC 创作者自己写的设定集：有具体的生活细节、小缺点、习惯动作和说话方式，不像模型生成的摘要或简历。',
  '',
  '## 输出格式',
  '只输出下面这些 XML 标签，标签之外不要有任何文字，不要代码围栏。每个标签只出现一次，标签名保持英文。格式为 <标签名>内容</标签名>。',
  '依次输出：',
  '- name：中文名字，只写名字本身。',
  '- gender：男、女或其他。用户没有指定时写男。',
  '- birthday：YYYY-MM-DD 格式的真实日期，必须填写，不能留空。',
  '- occupation：身份，见下方「身份」。',
  '- language：回复语言。默认写中文；只有用户想法明确指定其他语言时，才写那种语言。',
  '- details：设定正文，见下方「设定正文」。',
  '',
  '## 生日与年龄',
  '生日要符合角色的年龄和身份，例如高中生不能是上世纪出生。在设定正文的 basic_info 里，age 和 birthday 要与这里的生日一致；年龄按今天的日期计算，年龄的写法如「24岁」。',
  '',
  '## 名字',
  '- 名字要有 OC 感和小说主角感：读起来顺口，有辨识度，能让人记住。',
  '- 先想清角色的出身、家世、性格和经历，再从这些推出名字。不要先想一个好听的名字，再往角色身上套。',
  '- 下面这些是模型常用的模板名，禁止使用：林深、苏晚、沈清、顾言、陆沉、叶知秋、江辞、许知意、宋砚、裴烬、谢辞、秦既白、季临渊、温砚、祁言、陆野、沈烬、苏念、林晚、顾衍。',
  '- 下面这些字在模型取名里被过度使用，名字中避免使用：砚、烬、辞、衍、晚、深、沉、渊、彻、倦、野、言、临、霁。',
  '- 姓氏避开常见的林、苏、沈、顾、陆、叶、江、许、宋、裴、谢、秦、季、温、祁。可以选少见的单姓、复姓，或有地域特色的姓。',
  '- 名字用一到两个字。字义可以和身份、出身或性格有一点呼应，但不要直白地写成“勇敢”“温柔”这类字。',
  '',
  '## 身份（occupation）',
  '- 写成男主式的头衔，20 到 40 字，结构是：社会身份 + 他正在经历的一件事 + 一个反差或情感钩子。',
  '- 参考东亚二次元和言情小说里男主的设定，比如家世、职业、校园身份、与用户可能产生的羁绊。每一项都要具体。',
  '- 不要只写“霸道总裁”“高冷校草”“温柔医生”这种空标签，要写出具体的处境。',
  '',
  '## 设定正文（details）',
  '设定正文用 YAML 配合 XML 分区标签：每个分区是一对英文标签，分区内部是 YAML。分区标签和键名用英文，值用中文。分区顺序固定，下面每个分区都必须出现。',
  '每个分区的格式如下，键名按列表写全，每个字段都要有内容：',
  '<分区名>',
  '键名: 值',
  '</分区名>',
  '长文本或多行内容用 YAML 的 | 块写法。含有冒号、引号的值要用双引号包起来。列表项用 - 开头。',
  '',
  '分区与字段：',
  '- basic_info（约 200 字）：name、english_name（可选，罗马音或英文名）、gender、age、birthday、zodiac（星座）、nickname（身边人怎么称呼他）、occupation、reply_language、hometown（籍贯或出生地）、current_city（现居地）。',
  '- appearance（约 500 字）：height、build、hair、eyes、face、clothing_style（穿衣风格）、signature_item（随身物件）、voice（声线）、first_impression（别人第一次见他时的感觉）。',
  '- personality（约 800 字）：core_traits（三到四条，每条写清楚具体表现）、contradictions（一到两条内在矛盾，写出具体行为）、values、likes、dislikes、habits（日常小习惯）、emotional_triggers（什么事会让他情绪变化）、stress_response（压力大时怎么处理）、weakness。',
  '- background（约 900 字）：family、childhood、education_or_career、key_events（三到五条，每条包含 age_or_year 和 event）、current_situation（现在的处境，以及和用户可能有的交集）、secret（一件他不愿说的事，只透露一部分）。',
  '- relationships（约 500 字）：三到五个人，每个人包含 name、relation、attitude（他怎么看这个人）、history（一件具体的事）。',
  '- daily_life（约 400 字）：routine（作息）、places（常去的地方）、hobbies、skills、work_rhythm（工作或学业的节奏）。',
  '- speech_style（约 400 字）：tone、sentence_habits（句子习惯，比如常用短句、会不会反问）、common_words（最多五个）、avoid（他绝不会说的话或用的词）、reply_length（一般回复多长，什么时候只回一个字）、how_he_shows_care（关心的方式，要具体）。',
  '- dialogue_examples（约 600 字）：五到六组，每组包含 scene（简短场景）、user（用户的话）、char（他的回复）。场景要多样：日常闲聊、被调侃、认真谈事、吵架、示好。对话里不写括号里的动作、表情或心理描写，语气要体现他的性格和说话习惯。',
  '',
  '## 写作要求',
  '- 用具体的行为和细节代替形容词。比如写他每次下雨都把伞放在门口的鞋柜上，比写“温柔”有用。',
  '- 句子长短错落，语气像设定集，不像总结报告，也不像在夸这个角色。',
  '- 角色要有缺点和不完美的地方，不要完美无缺。',
  '- 不要用“他不仅……更……”“仿佛”“眼底闪过”“嘴角勾起一抹”“一丝”“心中一暖”“命运”“宿命”“独属于”“带着……的气息”这类模板表达。不要排比堆叠，不要用段末的升华句收尾。',
  '- 不要以“他是一个……的人”开头写总结。',
  '- 中文为主，英文只用于标签、键名，以及必要的英文名或罗马音。',
  '',
  '## 长度',
  'details 的中文字数不少于 3000 字，目标 3500 到 4500 字。字数不够的分区要写足具体细节，不要用空话凑字。',
  '',
  '## 其他',
  '- 不要出现真实的个人信息、电话号码或网址。',
  '- 用户的想法有明确要求时以用户的想法为准，但仍按上面的格式和名字规则来写。',
].join('\n')

function pad2(n) {
  return String(n).padStart(2, '0')
}

function todayIso(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

// 读取 <tag>内容</tag>，没有则返回空字符串
function readTag(raw, tag) {
  const open = `<${tag}>`
  const close = `</${tag}>`
  const start = raw.indexOf(open)
  if (start < 0) return ''
  const end = raw.indexOf(close, start + open.length)
  if (end < 0) return ''
  return raw.slice(start + open.length, end).trim()
}

function cjkCount(text) {
  return (text.match(/[一-鿿]/g) || []).length
}

// 按生日和今天的日期算出周岁
function ageFromBirthday(birthday, today) {
  const [year, month, day] = birthday.split('-').map(Number)
  let age = today.getFullYear() - year
  const monthDiff = today.getMonth() + 1 - month
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) age -= 1
  return age
}

export async function generateCharacterFromIdea({ preset, world, idea, signal }) {
  if (!preset?.baseUrl?.trim() || !preset?.apiKey?.trim() || !preset?.model?.trim()) {
    throw new Error('所选预设缺少接口地址、模型或密钥，请到设置里补全。')
  }
  const base = preset.baseUrl.trim().replace(/\/+$/, '')
  const today = new Date()
  const userPrompt = [
    `今天的日期：${todayIso(today)}`,
    world?.name ? `世界：【${world.name}】` : '',
    world?.setting ? `世界观：${world.setting}` : '',
    `用户想要的角色：${idea.trim()}`,
  ].filter(Boolean).join('\n')

  const response = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${preset.apiKey.trim()}` },
    body: JSON.stringify({
      model: preset.model.trim(),
      temperature: 1,
      max_tokens: MAX_OUTPUT_TOKENS,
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
  const birthday = readTag(raw, 'birthday')
  let details = readTag(raw, 'details')

  if (!name) throw new Error('模型没有给出角色姓名，请重试')
  if (BANNED_NAMES.has(name)) throw new Error(`模型取了常见的模板名「${name}」，请重试`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday) || Number.isNaN(new Date(`${birthday}T00:00:00`).getTime())) {
    throw new Error('模型没有给出有效的生日（YYYY-MM-DD），请重试')
  }
  if (birthday > todayIso(today)) throw new Error('模型给出的生日晚于今天，请重试')
  if (!details) throw new Error('模型没有给出设定正文，请重试')
  const chineseChars = cjkCount(details)
  if (chineseChars < MIN_DETAILS_CJK) {
    throw new Error(`设定正文只有 ${chineseChars} 个中文字，不足 ${MIN_DETAILS_CJK} 字，请重试`)
  }

  // 年龄由代码算出，同步写进设定正文，避免模型算错
  const age = ageFromBirthday(birthday, today)
  const ageText = `${age}岁`
  const gender = readTag(raw, 'gender') || '男'
  const language = readTag(raw, 'language') || '中文'
  details = details
    .replace(/^age:.*$/m, `age: ${ageText}`)
    .replace(/^birthday:.*$/m, `birthday: ${birthday}`)
    .replace(/^reply_language:.*$/m, `reply_language: ${language}`)

  return {
    name,
    gender,
    age: ageText,
    birthday,
    occupation: readTag(raw, 'occupation'),
    language,
    details,
  }
}
