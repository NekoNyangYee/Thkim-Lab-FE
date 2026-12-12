const storedIdPattern = /^[0-9a-f]{32}$/i
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function parseChatId(value: string | undefined) {
  if (!value || (!storedIdPattern.test(value) && !uuidPattern.test(value))) return null
  return value.replaceAll('-', '').toLowerCase()
}

export function chatPath(id: string) {
  const value = parseChatId(id)
  if (value === null) throw new Error('Invalid chat UUID')
  return '/chat/' + [value.slice(0, 8), value.slice(8, 12), value.slice(12, 16), value.slice(16, 20), value.slice(20)].join('-')
}
