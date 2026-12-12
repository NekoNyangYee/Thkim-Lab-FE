import type { TextBatch } from '@/hooks/useStreamingText'

type MarkdownNode = {
  type: string
  tagName?: string
  value?: string
  position?: { start: { offset?: number }; end: { offset?: number } }
  properties?: Record<string, string[] | string>
  children?: MarkdownNode[]
}

const NO_SPLIT = new Set(['pre', 'code'])

function textNode(value: string): MarkdownNode {
  return { type: 'text', value }
}

function fadeText(node: MarkdownNode, batches: TextBatch[], now: number) {
  const value = node.value ?? ''
  const start = node.position?.start.offset
  const end = node.position?.end.offset
  // Escapes or entities can change the rendered length. Leave those nodes intact.
  if (start === undefined || end === undefined || end - start !== value.length) return [node]

  const pieces: MarkdownNode[] = []
  let cursor = start
  for (const batch of batches) {
    const from = Math.max(start, batch.start)
    const to = Math.min(end, batch.end)
    if (from >= to) continue
    if (cursor < from) pieces.push(textNode(value.slice(cursor - start, from - start)))
    const child = textNode(value.slice(from - start, to - start))
    pieces.push({
      type: 'element',
      tagName: 'span',
      properties: {
        className: ['reply-text-fade'],
        style: 'animation-delay: -' + Math.max(0, now - batch.shownAt).toFixed(0) + 'ms',
      },
      children: [child],
    })
    cursor = to
  }
  if (!pieces.length) return [node]
  if (cursor < end) pieces.push(textNode(value.slice(cursor - start)))
  return pieces
}

export function fadeMarkdown(batches: TextBatch[]) {
  return (tree: MarkdownNode) => {
    const now = performance.now()
    function visit(node: MarkdownNode) {
      if (!node.children || NO_SPLIT.has(node.tagName ?? '')) return
      node.children = node.children.flatMap(child => {
        if (child.type === 'text') return fadeText(child, batches, now)
        visit(child)
        return [child]
      })
    }
    visit(tree)
  }
}
