// Product and brand text is plain text: remove every HTML tag (XSS protection).
export const cleanText = (value) =>
  typeof value === 'string'
    ? value.replace(/<[^>]*>/g, '').replace(/[<>]/g, '').trim()
    : value;