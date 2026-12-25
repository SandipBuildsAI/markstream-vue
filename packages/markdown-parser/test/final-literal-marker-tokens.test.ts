import { describe, expect, it } from 'vitest'
import { getMarkdown, parseMarkdownToStructure } from '../src'

let counter = 0

function parse(markdown: string, final = true) {
  const md = getMarkdown(`final-literal-markers-${counter++}`)
  return parseMarkdownToStructure(markdown, md, { final }) as any[]
}

/** Concatenated visible text of the first paragraph (text + inline code). */
function paragraphText(markdown: string, final = true) {
  const nodes = parse(markdown, final)
  const paragraph = nodes[0] as any
  const walk = (n: any): string => {
    if (!n)
      return ''
    if (Array.isArray(n))
      return n.map(walk).join('')
    if (n.type === 'text' || n.type === 'plain')
      return String(n.content ?? '')
    if (n.type === 'inline_code')
      return String(n.code ?? '')
    return [...(n.children ?? []), ...(n.items ?? [])].map(walk).join('')
  }
  return walk(paragraph)
}

describe('literal marker-only text tokens survive a final parse', () => {
  it('keeps a literal trailing asterisk after emphasis', () => {
    // CommonMark: `*italic**` -> <em>italic</em>*
    expect(paragraphText('*italic**')).toBe('italic*')
  })

  it('keeps a literal trailing asterisk after strong', () => {
    // CommonMark: `**bold***` -> <strong>bold</strong>*
    expect(paragraphText('**bold***')).toBe('bold*')
  })

  it('keeps a literal pipe-only paragraph', () => {
    expect(paragraphText('|')).toBe('|')
  })

  it.each([
    'It costs 100$',
    'Prices in US$\nper unit',
    '[`Vec`] is a growable array',
    '`a`<`b`',
  ])('keeps a literal `$`, `[` or `<`: %j', (source) => {
    expect(paragraphText(source)).toBe(source.replaceAll('`', ''))
  })

  it('keeps table cells that hold a single `$`, `<` or `[`', () => {
    const [table] = parse('| Sign | Name |\n|---|---|\n| $ | dollar |\n| < | less than |\n| [ | bracket |')
    expect(table.rows.map((row: any) => row.cells[0].children)).toMatchObject([
      [{ type: 'text', content: '$' }],
      [{ type: 'text', content: '<' }],
      [{ type: 'text', content: '[' }],
    ])
  })

  it('keeps the `[` in front of inline code in a list item', () => {
    const [list] = parse('- [`no-var`] Require let or const')
    expect(list.items[0].children[0].children).toMatchObject([
      { type: 'text', content: '[' },
      { type: 'inline_code', code: 'no-var' },
      { type: 'text', content: '] Require let or const' },
    ])
  })

  it('keeps a `1` after a hard line break', () => {
    expect(parse('Total:  \n1')[0].children).toMatchObject([
      { type: 'text', content: 'Total:' },
      { type: 'hardbreak' },
      { type: 'text', content: '1' },
    ])
  })

  it('still hides a trailing `$` while streaming', () => {
    expect(paragraphText('It costs 100$', false)).toBe('It costs 100')
  })

  it('still drops the mid-state asterisk tail while streaming', () => {
    // While streaming, a trailing `*` that never opened anything is the user
    // still typing a delimiter, so the mid-state artifact is still removed.
    expect(paragraphText('*italic**', false)).toBe('italic')
  })
})
