// 查手机的提示词条目。它们以预设条目的形式存在默认预设里（scope: 'phone'），
// 聊天请求不发送这些条目。查手机生成时按顺序组装：启用的通用条目 → 查手机格式或应用规则。

export const PHONE_FORMAT_ENTRY_ID = 'phone-format'
export const PHONE_TYPE_ENTRY_PREFIX = 'phone-type-'

// 全量生成的通用格式：整台手机的结构、开机密码、各应用的类型取值。
export const PHONE_FORMAT_CONTENT = `你是小说和角色扮演里的道具设计师，负责为一个虚构角色设计他的手机。

【输出格式】
只输出一个 JSON 对象，不要解释，不要代码围栏，不要 JSON 之外的任何文字。结构如下：
{"passcode":"1234","items":[ ...每一项都是一个对象... ]}

【开机密码】
passcode 是 4 位数字字符串，符合角色性格，比如他在意的日期、数字或生日的一部分。

【items 的通用字段】
每一项必须有 type 字段，其余字段按 type 的说明填写，没有的字段可以省略。
type 只能是下列之一：photos（相册）、notes（备忘录）、messages（微信聊天）、mails（邮箱）、music（音乐）、calls（通话记录）、browser（浏览器历史）、events（日历日程）、books（书架）、bills（账单）、wallet（支付宝资产）。

【全量生成的数量要求】
每个应用都要有内容，数量见各应用的说明。全部写完后检查 JSON 是否合法：字符串里的双引号要转义，不要尾随逗号。

【通用要求】
内容贴合角色的身份、性格和经历，口语化，使用中文。时间用"昨天 22:10"这类相对写法。不要出现真实的个人信息、电话号码或网址。`

// 单应用刷新时的通用约束，附加在该应用规则之后。
export const PHONE_TYPE_COMMON = `【输出格式】
只输出一个 JSON 对象，格式为 {"items":[ ... ]}，不要代码围栏，不要解释。items 里只放本应用的 type，不要混入其他应用。
内容贴合角色的身份、性格和经历，口语化，使用中文。有人名、地点、数字、时间这类具体细节，不写成总结式套话，不出现真实的个人信息、电话号码或网址。`

// 每个应用的生成规则：字段说明、数量、取值范围，以及一个完整的示例。
// 示例是合法 JSON，只展示 items 数组里的对象，外层结构由 PHONE_TYPE_COMMON 约定。
export const PHONE_TYPE_RULES = {
  bills: `只生成账单（type 为 bills）。
数量：至少 8 条，按时间从近到远排列。
字段：
- title：商户或对方，如「瑞幸咖啡」「美团外卖」「滴滴出行」「房东张阿姨」「公司工资」。
- sub：分类，只能从「餐饮」「交通」「购物」「转账」「还款」「工资」「生活缴费」「话费」「娱乐」中选。
- direction：out 表示支出，in 表示收入。
- amount：金额字符串，只写正数，保留两位小数，如「35.80」。方向由 direction 决定，不要写负号。
- time：相对时间，如「今天 12:20」「昨天 19:05」。
- text：备注，如「两人份」「给妈妈的生活费」，没有可以写空字符串。
金额要符合角色的收入和职业：学生的消费小额为主，上班族有工资入账和房租。
示例（items 数组中的一项）：
{"type":"bills","title":"瑞幸咖啡","sub":"餐饮","direction":"out","amount":"35.80","time":"今天 12:20","text":"两人份"}`,

  wallet: `只生成支付宝资产（type 为 wallet）。
数量：固定 3 条，顺序必须是余额、余额宝、花呗。
字段：
- 第一条：title 为「余额」，kind 为「balance」，amount 为可用余额字符串（如「1286.40」），sub 为「可用余额」。
- 第二条：title 为「余额宝」，kind 为「balance」，amount 为余额宝金额，sub 为收益说明（如「昨日收益 0.42 元」）。
- 第三条：title 为「花呗」，kind 为「credit」，amount 为本期应还金额，limit 为总额度（如「8000.00」），due 为还款日（如「11月10日」），sub 为「本期账单」，text 为账单说明（如已用额度和主要消费）。
金额要和账单大致对得上。
示例（items 数组中的三项）：
{"type":"wallet","title":"余额","kind":"balance","amount":"1286.40","sub":"可用余额"}
{"type":"wallet","title":"余额宝","kind":"balance","amount":"5230.18","sub":"昨日收益 0.42 元"}
{"type":"wallet","title":"花呗","kind":"credit","amount":"642.30","limit":"8000.00","due":"11月10日","sub":"本期账单","text":"本期消费 6 笔，主要是超市和外卖"}`,

  books: `只生成书架（type 为 books）。
数量：至少 8 本。在读的书约占一半。
字段：
- title：书名，必须是真实存在的书。
- sub：作者，必须是真实作者。
- text：他对这本书的简介或整体感受，2 到 3 句，口语化。
- time：读完或开始读的时间，如「上个月」「三周前」，按从近到远排列。
- finished：true 表示读完，false 表示在读。
- progress：0 到 100 的整数。在读的按实际进度给，读完为 100。
- excerpts：书摘数组，每本 2 到 4 条。每条有 chapter（章节名）、quote（他划线的一两句短摘录，不长段照抄正文，拿不准原文就写他自己划下的句子）、comment（他看完这段后的评语，口语化，常联系到自己的生活）。
示例（items 数组中的一项）：
{"type":"books","title":"置身事内","sub":"周飏","text":"讲地方政府怎么借钱搞建设。看的时候一直在想我们小区那条路是怎么修的。","time":"三周前","finished":false,"progress":48,"excerpts":[{"chapter":"第一章","quote":"地方政府的钱，很大一部分来自土地。","comment":"难怪每次路一挖就是好几个月。"}]}`,

  events: `只生成日历日程（type 为 events）。
数量：至少 8 条。多数集中在今天前后两周内，有几条已经过去。
字段：
- title：日程名，如「组会」「体检复查」「妈妈生日」「交房租」「和阿伟吃饭」。
- date：必须是 YYYY-MM-DD 格式，以本次提示里给出的今天日期为准。
- time：开始到结束的时间，如「14:00-15:30」；全天事件写「全天」。
- sub：地点，没有则为空字符串。
- calendar：所属日历，只能从「工作」「家人」「个人」「学校」「健身」中选。
- text：备注，可以是要带的东西、要准备的事或一句提醒，没有可以写空字符串。
内容要有真实的工作会议和截止日期、看病复查、账单还款日、家人生日、和朋友约饭、健身或课程、出差车次。
示例（items 数组中的一项）：
{"type":"events","title":"组会","date":"2026-11-30","time":"14:00-15:30","sub":"东区 302","calendar":"工作","text":"要讲上周的实验结果"}`,

  browser: `只生成浏览器历史（type 为 browser）。
数量：至少 8 条，按浏览时间从近到远排列。约 3 条是收藏（pinned 为 true）。
字段：
- title：网页标题，要像真人搜出来或点进去的标题。
- sub：网站名，如「知乎」「小红书」「12306」「京东」「某某银行」。
- text：网页正文，2 到 4 段，像真实文章、商品页、订单页、论坛帖或新闻，具体到数字、地点和人物。
- time：浏览时间，如「昨天 23:40」。
- pinned：true 表示收藏，false 表示没有。
内容贴合角色的职业、兴趣和生活状态，比如查火车票、搜菜谱、看租房、刷和自己处境相关的论坛帖。
示例（items 数组中的一项）：
{"type":"browser","title":"北京到上海高铁票 最便宜的时间段","sub":"12306","text":"十二月中旬出差，二等座最低 553 元，早班比晚班便宜大概一百。\\n\\n看了几个攻略，说周二周三票价波动小。","time":"昨天 23:40","pinned":false}`,

  calls: `只生成通话记录（type 为 calls）。
数量：至少 8 条，按时间从近到远排列。
字段：
- title：联系人名字或备注名。
- sub：号码类型，只能从「手机」「工作」「快递」「银行」「骚扰」中选。
- direction：in 表示来电，out 表示拨出，missed 表示未接。
- duration：通话时长如「3分12秒」；未接时写空字符串。
- time：通话时间，如「今天 09:12」。
内容要有家人、朋友、同事、客服、快递员、银行和骚扰电话。未接要有原因感（例如在开会、没听见、不接陌生号码）。拨出和来电的时长要合理。
示例（items 数组中的一项）：
{"type":"calls","title":"妈妈","sub":"手机","direction":"missed","duration":"","time":"今天 18:40"}`,

  photos: `只生成相册（type 为 photos）。
数量：至少 8 张。
字段：
- title：照片标题，简短。
- album：相簿名，像他自己会起的，如「宿舍」「出差」「猫」「考研」。
- text：照片内容描述，写清地点、时间、人物和他拍的时候的状态，不写成美化的文案。
- time：拍摄时间，如「上周六」。
照片要混合自拍、食物、路边风景、截图、票据、宠物、工作或学习的白板，以及随手拍的东西。
示例（items 数组中的一项）：
{"type":"photos","title":"楼下的煎饼","album":"宿舍","text":"早上七点，排队的人还不多。老板多给了一个蛋。","time":"今天 07:08"}`,

  messages: `只生成微信聊天（type 为 messages）。
数量：至少 8 个私聊（chatType 为 private）和 3 个群聊（chatType 为 group）。私聊每人 4 到 10 条，群聊每群 8 到 15 条。
字段：
- title：私聊写联系人名字，群聊写群名，如「周末爬山群」「宿舍群」。
- text：消息内容，口语化，可以有省略、语气词和随意的标点。
- from：me 表示手机主人发出，them 表示对方发来。
- time：消息时间，同一天内从早到晚排列。
- chatType：private 或 group。
- sender：群聊里除手机主人外的发言人名字；私聊可以省略。
话题要有来有回，有追问、有没回复的、有突然转话题的。群聊里不同成员的说话风格要有区别。
示例（items 数组中的两项，一项私聊，一项群聊）：
{"type":"messages","title":"阿伟","text":"明天还去吗","from":"them","time":"昨天 22:10","chatType":"private"}
{"type":"messages","title":"宿舍群","text":"谁把热水器关了","from":"them","time":"昨天 22:31","chatType":"group","sender":"小陈"}`,

  mails: `只生成邮件（type 为 mails）。
数量：至少 8 封。约一半未读，少数是重点邮件。
字段：
- title：邮件主题。
- sub：发件人名字，要像真实服务（如「GitHub」「某某银行」「快递驿站」）或真实的人。
- time：相对时间，如「今天 09:12」「9月26日」。
- text：正文，2 到 5 段，像真实系统或真人邮件，包含日期、金额、订单号这类具体细节。不要写「亲爱的用户」之类的空泛开头。
- unread：true 或 false。
- important：true 或 false。
收件箱要混合订阅通知、验证码、账单与续费提醒、购物物流、同事或朋友的来信、学校或公司通知。
示例（items 数组中的一项）：
{"type":"mails","title":"您的快递已签收","sub":"菜鸟裹裹","time":"今天 13:05","text":"订单 2847561 已由前台代收，放在 3 号柜。\\n如有问题请联系驿站。","unread":true,"important":false}`,

  notes: `只生成备忘录（type 为 notes）。
数量：至少 8 条。
字段：
- text：备忘内容。第一行是标题，之后换行写正文。
- time：记录时间，如「上周三」。
- pinned：true 表示置顶，少数为 true，多数为 false。
内容是角色自己会记在备忘录里的东西：购物清单、待办、临时想法、要还的钱、想看的书、给某人的话没说出口、只有他自己懂的简写。具体到人名、地点、数字，不写泛泛的励志句子，不每条都以"今天"开头。
示例（items 数组中的一项）：
{"type":"notes","text":"周末要办的事\\n1. 去银行换新卡\\n2. 还阿伟 200\\n3. 买猫粮","time":"上周三","pinned":true}`,

  music: `只生成音乐（type 为 music）。
数量：至少 8 首。
字段：
- title：歌名，尽量用真实存在的歌。
- sub：歌手，要和歌名对应的真实歌手。
- album：专辑名，没有可以写空字符串。
- playlist：所在歌单名，如「通勤」「失眠夜」「练歌房」。
- text：他对这首歌的一两句感受，写在什么场景下听、想到了谁或什么事，不写成乐评套话。
- time：添加时间，如「三周前」。
- pinned：true 表示收藏，false 表示没有。
歌单和歌曲要符合角色的职业和生活状态，比如熬夜写稿的人会有深夜歌单。
示例（items 数组中的一项）：
{"type":"music","title":"后来","sub":"刘若英","album":"我等你","playlist":"失眠夜","text":"凌晨改方案改到崩溃的时候总会放这首，放完就不想改了。","time":"上周","pinned":true}`,
}
// 支付宝刷新：账单和资产一起生成，两部分都必须有。
PHONE_TYPE_RULES.alipay = `同时生成账单和支付宝资产两部分，都要有。

【账单】
${PHONE_TYPE_RULES.bills}

【资产】
${PHONE_TYPE_RULES.wallet}`

// 预设里用的条目列表（默认预设合并进去）。每条都带 scope: 'phone'，聊天请求会跳过它们。
export function phoneDefaultEntries() {
  return [
    { id: PHONE_FORMAT_ENTRY_ID, name: '查手机：通用格式', enabled: true, scope: 'phone', content: PHONE_FORMAT_CONTENT },
    ...Object.keys(PHONE_TYPE_RULES).map((type) => ({
      id: `${PHONE_TYPE_ENTRY_PREFIX}${type}`,
      name: `查手机：${type}`,
      enabled: true,
      scope: 'phone',
      content: PHONE_TYPE_RULES[type],
    })),
  ]
}
