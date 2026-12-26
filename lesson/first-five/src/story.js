// Optional inspirations use only a fixed theme. Never send film state, user
// captions, drawing data, file names or audio to a model.
export const themes = ['失物重聚', '一個秘密', '勇氣和友情', '奇妙旅行']
export function storyPrompt(theme) {
  if (!Number.isInteger(theme) || theme < 0 || theme >= themes.length) throw Error('Unknown theme')
  return (
    '請用繁體中文書面語，為香港小學紙偶劇寫一個有起承轉合的短故事。主角是一條會走路的金魚。主題是「' +
    themes[theme] +
    '」。只回傳一個 JSON 物件 {"lines":["電車對白","街市對白","海旁對白"]}。場景依次是電車、街市、海旁。由金魚以第一人稱說出三句對白，第二句出現意外，第三句回應第一句。每句 4 至 24 字，香港繁體字，生動、適合小童、不含人名或品牌，不要場景說明、引號、網址或任何其他欄位。'
  )
}
export function storyLines(data) {
  if (!data || Object.keys(data).length !== 1 || !Array.isArray(data.lines) || data.lines.length !== 3)
    return null
  if (
    !data.lines.every(
      (t) =>
        typeof t === 'string' &&
        t === t.trim() &&
        t.length >= 4 &&
        t.length <= 30 &&
        /[\u3400-\u9fff]/.test(t) &&
        /^[\u3400-\u9fffA-Za-z0-9，。！？、；：「」……⋯～《》『』（）— \-!?]+$/u.test(t),
    )
  )
    return null
  if (new Set(data.lines).size !== 3) return null
  return data.lines
}
