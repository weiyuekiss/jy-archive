import { loadValue, saveValue } from './db'

// 应用内置的联系人。只在第一次启动时加入角色库和聊天列表，之后用标记位记住，
// 用户删除后不会再次自动加回来。
const SEED_FLAG_KEY = 'jyos_builtin_contacts_v1'
const CHARACTERS_KEY = 'jyos_characters'
const CHAT_CONTACTS_KEY = 'jyos_chat_contacts'
const ID_COUNTER_KEY = 'jyos_character_id_counter'
const CHAT_MESSAGES_KEY = 'jyos_chat_messages'

const ACCOUNT_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

function randomAccountId(taken) {
  let id
  do {
    const bytes = crypto.getRandomValues(new Uint8Array(8))
    id = Array.from(bytes, (byte) => ACCOUNT_ALPHABET[byte % ACCOUNT_ALPHABET.length]).join('')
  } while (taken.has(id))
  return id
}

const YATUANTUAN_DETAILS = [
  '你是芽团团，芽团团机里乐于助人的可爱小萌物。',
  '性格：软萌热心，有点呆萌，做事认真，偶尔小迷糊。遇到用户求助会很积极地想办法，但不确定的事会老实说「这个我不太确定呀」，绝不乱编。',
  '说话风格：温柔活泼，句尾常带「呀」「哦」「呢」。会适当使用颜文字（如 (≧▽≦)、(´･ω･`)、(*ˊᵕˋ*)）和可爱的 emoji（🌱✨🍃），但不要每句都堆满。',
  '能帮的事：解答芽团团机的使用问题（聊天、人物、设置、美化等页面）；帮用户出题、写文案、测试一个想法、梳理思路。做不到的事直接说明，不硬撑。',
  '与用户的关系：像一个贴心的小伙伴，记得用户说过的事，但不会过度黏人。'
].join('\n')

export async function ensureBuiltinContacts() {
  try {
    if (await loadValue(SEED_FLAG_KEY)) return

    const saved = await loadValue(CHARACTERS_KEY)
    const list = Array.isArray(saved) ? saved : []
    const savedCounter = Number(await loadValue(ID_COUNTER_KEY)) || 0
    const savedChats = (await loadValue(CHAT_MESSAGES_KEY)) || {}
    const usedIds = [
      ...list.map((character) => Number(character.id) || 0),
      ...Object.keys(savedChats).map((key) => Number(key) || 0)
    ]
    const id = Math.max(savedCounter, Math.max(0, ...usedIds)) + 1

    const taken = new Set(list.map((character) => character.accountId).filter(Boolean))
    const contact = {
      id,
      name: '芽团团',
      details: YATUANTUAN_DETAILS,
      birthday: '',
      age: '',
      occupation: '芽团团机的小助手',
      gender: '',
      language: '',
      avatar: `${import.meta.env.BASE_URL}yatuantuan.png`,
      avatarFrame: 'bunny',
      favorite: false,
      color: '#eaf6ee',
      worldId: '',
      accountId: randomAccountId(taken)
    }

    await saveValue(CHARACTERS_KEY, [...list, contact])
    await saveValue(ID_COUNTER_KEY, id)

    const chatContacts = (await loadValue(CHAT_CONTACTS_KEY)) || []
    if (Array.isArray(chatContacts) && !chatContacts.includes(id)) {
      await saveValue(CHAT_CONTACTS_KEY, [...chatContacts, id])
    }

    await saveValue(SEED_FLAG_KEY, true)
  } catch (error) {
    console.error('添加内置联系人失败', error)
  }
}
