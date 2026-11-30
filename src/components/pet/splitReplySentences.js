// 把角色回复里的句号当作分句符：一条文字消息含多个句子时，拆成多条消息依次发出。
// 只拆分 type 为 text 且拆出两段以上的消息；只有一句的消息保持原样。
// 译文随原文同步拆分：译文按句号切开后，与原文的句子一一对应。
// 若译文的句数与原文对不上，整段译文只放在第一条，其余条不带译文（不再无故清空）。
// 回复引用和表情回应放在第一条，状态栏放在最后一条。

const SEP = '。'

function splitBySep(text) {
  return text.split(SEP).map((part) => part.trim()).filter(Boolean)
}

export function splitSentenceReplies(replies) {
  return replies.flatMap((reply) => {
    if (reply.type !== 'text' || typeof reply.text !== 'string') return [reply]
    const parts = splitBySep(reply.text)
    if (parts.length <= 1) return [reply]

    const translationParts = typeof reply.translation === 'string' && reply.translation.trim()
      ? splitBySep(reply.translation)
      : []
    const aligned = translationParts.length === parts.length

    return parts.map((text, index) => {
      const first = index === 0
      const last = index === parts.length - 1
      let translation = ''
      if (aligned) translation = translationParts[index]
      else if (first) translation = reply.translation || ''
      return {
        ...reply,
        text,
        translation,
        replyTo: first ? reply.replyTo ?? null : null,
        reactionEmoji: first ? reply.reactionEmoji ?? null : null,
        reactionTo: first ? reply.reactionTo ?? null : null,
        status: last ? reply.status ?? null : null,
      }
    })
  })
}
