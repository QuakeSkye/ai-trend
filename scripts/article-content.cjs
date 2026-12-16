// Keep filters host-specific. Headings about subscriptions can be actual article content.
exports.cleanArticle = (url, value) => {
  const host = new URL(url).hostname
  let md = value
  if (host === 'blog.google') {
    md = md.replace(/^#{2,4} (?:Get the latest news from Google in your inbox|(?=[^\n]*Google)[^\n]{0,60}收件箱[^\n]{0,60})\s*$(?=[\s\S]{0,800}(?:unsubscribe|退订))[\s\S]*/im, '')
      .replace(/^(?:- )?x\.com\s+(?:- )?Facebook\s+(?:- )?LinkedIn\s+(?:- )?Mail\s*$/gim, '')
      .replace(/^(?:您的浏览器不支持音频[^。\n]*。|Your browser does not support the audio element\.)$/gim, '')
  } else if (host === 'openai.com' || host === 'www.openai.com') {
    md = md.replace(/^## (?:OpenAI <3 (?:startups|初创企业)|Get OpenAI for Business updates|获取 OpenAI [^\n]*动态|Keep reading|延伸阅读|继续阅读)\s*$(?=[\s\S]{0,800}\[\[IMG:)[\s\S]*/im, '')
      .replace(/(?:\n-\s*(?:2026|ChatGPT|网络安全|软件与工程|Cybersecurity|Software & Engineering)\s*)*\n## (?:Author|作者)\s*$/i, '')
  } else if (host === 'www.lennysnewsletter.com' || host === 'lennysnewsletter.com') {
    // Lenny's newsletter can contain several episodes. Remove individual ad blocks,
    // never everything following the first sponsor heading.
    md = md.replace(/^(?:Brought to you by|本期赞助商)[:：][ \t]*\n(?:[ \t]*\n|[A-Za-z][\w .&-]{0,48}[—–][^\n]*(?:\n|$))+/gim, '\n')
      .replace(/^(?:Listen now on|即刻收听[:：])\s*YouTube\s*•\s*Spotify\s*•\s*Apple Podcasts[^\n]*$/gim,'')
      .replace(/^(?:If you.re enjoying these episodes, reply|如果你喜欢这些内容，欢迎直接回复邮件)[^\n]*(?=[\s\S]{0,400}Lenny)[\s\S]*$/im, '')
      .replace(/([^\n])↳/g,'$1\n\n↳')
  } else if (host === 'simonwillison.net') {
    md = md.replace(/^#{2,3} (?:Recent entries|Recent posts|近期文章|Monthly briefing|每月简报)\s*$(?=[\s\S]{0,1500}(?:Sponsor me|赞助我|\$10))[\s\S]*/im, '')
  }
  return md.trim()
}

// Image refreshes must never pair a historical article with an unrelated redirect.
exports.sameArticle = (text, markdown) => {
  if (!text || !markdown) return false
  const norm = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  const original = norm(text)
  const next = norm(markdown)
  if (original.length < 64) return original.length > 0 && next.includes(original)
  const samples = 24
  let hits = 0
  for (let i = 0; i < samples; i++) {
    const pos = Math.floor(i * (original.length - 24) / (samples - 1))
    if (next.includes(original.slice(pos, pos + 24))) hits++
  }
  return hits >= samples / 2
}

exports.visibleImages = (images, md) => {
  const ids = new Set([...md.matchAll(/\[\[IMG:(\d+)\]\]/g)].map(m => Number(m[1])))
  return (images || []).filter((img, i) => ids.has(Number(img.id) || i + 1))
}
