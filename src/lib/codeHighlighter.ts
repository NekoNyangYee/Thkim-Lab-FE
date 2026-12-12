import { createHighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'

let highlighter: ReturnType<typeof createHighlighterCore> | undefined

export async function highlightCode(code: string, language: string) {
  highlighter ??= createHighlighterCore({
    engine: createJavaScriptRegexEngine(),
    themes: [import('@shikijs/themes/github-dark')],
    langs: [
      import('@shikijs/langs/javascript'), import('@shikijs/langs/typescript'), import('@shikijs/langs/tsx'),
      import('@shikijs/langs/python'), import('@shikijs/langs/bash'), import('@shikijs/langs/json'),
      import('@shikijs/langs/html'), import('@shikijs/langs/css'), import('@shikijs/langs/sql'),
      import('@shikijs/langs/yaml'),
    ],
  })
  const engine = await highlighter
  return engine.codeToTokens(code, { lang: language, theme: 'github-dark' }).tokens
}
