import { For, type JSX } from 'solid-js'

type Block =
  | { type: 'heading'; level: 1 | 2; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'unordered-list'; items: string[] }
  | { type: 'ordered-list'; items: string[] }
  | { type: 'code'; language: string; code: string }

function parseMarkdown(markdown: string): Block[] {
  const lines = markdown.split('\n')
  const blocks: Block[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index].trimEnd()
    const trimmed = line.trim()

    if (!trimmed) {
      index += 1
      continue
    }

    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim()
      const codeLines: string[] = []
      index += 1

      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        codeLines.push(lines[index])
        index += 1
      }

      blocks.push({
        type: 'code',
        language,
        code: codeLines.join('\n'),
      })
      index += 1
      continue
    }

    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'heading', level: 1, text: trimmed.slice(2).trim() })
      index += 1
      continue
    }

    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'heading', level: 2, text: trimmed.slice(3).trim() })
      index += 1
      continue
    }

    if (trimmed.startsWith('- ')) {
      const items: string[] = []

      while (index < lines.length && lines[index].trim().startsWith('- ')) {
        items.push(lines[index].trim().slice(2).trim())
        index += 1
      }

      blocks.push({ type: 'unordered-list', items })
      continue
    }

    if (/^\d+\.\s/.test(trimmed)) {
      const items: string[] = []

      while (index < lines.length && /^\d+\.\s/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^\d+\.\s/, '').trim())
        index += 1
      }

      blocks.push({ type: 'ordered-list', items })
      continue
    }

    const paragraphLines: string[] = []

    while (index < lines.length) {
      const current = lines[index].trim()

      if (
        !current ||
        current.startsWith('# ') ||
        current.startsWith('## ') ||
        current.startsWith('- ') ||
        /^\d+\.\s/.test(current) ||
        current.startsWith('```')
      ) {
        break
      }

      paragraphLines.push(current)
      index += 1
    }

    blocks.push({
      type: 'paragraph',
      text: paragraphLines.join(' '),
    })
  }

  return blocks
}

function renderInline(text: string): JSX.Element[] {
  const parts = text.split(/(`[^`]+`)/g).filter(Boolean)

  return parts.map((part, index) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <code class="markdown-inline-code" data-part={index}>
        {part.slice(1, -1)}
      </code>
    ) : (
      <span data-part={index}>{part}</span>
    ),
  )
}

type MarkdownRendererProps = {
  markdown: string
}

function MarkdownRenderer(props: MarkdownRendererProps) {
  const blocks = () => parseMarkdown(props.markdown)

  return (
    <div class="markdown-body">
      <For each={blocks()}>
        {(block) => {
          switch (block.type) {
            case 'heading':
              return block.level === 1 ? (
                <h1 class="markdown-h1">{block.text}</h1>
              ) : (
                <h2 class="markdown-h2">{block.text}</h2>
              )
            case 'paragraph':
              return <p class="markdown-paragraph">{renderInline(block.text)}</p>
            case 'unordered-list':
              return (
                <ul class="markdown-list">
                  <For each={block.items}>
                    {(item) => <li>{renderInline(item)}</li>}
                  </For>
                </ul>
              )
            case 'ordered-list':
              return (
                <ol class="markdown-list markdown-list--ordered">
                  <For each={block.items}>
                    {(item) => <li>{renderInline(item)}</li>}
                  </For>
                </ol>
              )
            case 'code':
              return (
                <div class="markdown-code-block">
                  <ShowLanguage language={block.language} />
                  <pre>
                    <code>{block.code}</code>
                  </pre>
                </div>
              )
          }
        }}
      </For>
    </div>
  )
}

type ShowLanguageProps = {
  language: string
}

function ShowLanguage(props: ShowLanguageProps) {
  if (!props.language) {
    return null
  }

  return <p class="markdown-code-label">{props.language}</p>
}

export default MarkdownRenderer
