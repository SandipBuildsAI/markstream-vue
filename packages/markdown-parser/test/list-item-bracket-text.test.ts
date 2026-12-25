import { describe, expect, it } from 'vitest'
import { getMarkdown, parseMarkdownToStructure } from '../src'

/** The inline nodes of every list item. */
function parseItems(source: string, final: boolean): any[][] {
  const [list] = parseMarkdownToStructure(source, getMarkdown('list-item-bracket-text'), { final }) as any[]
  return list.items.map((item: any) => item.children[0].children)
}

describe('list items that start with a bracket', () => {
  it.each([true, false])('keeps the text when it only starts with an x (final: %s)', (final) => {
    expect(parseItems('- [XSS] Cross-site scripting\n- [xz-utils] Update to **5.6.2**\n- [CSRF] Forged requests', final)).toMatchObject([
      [{ type: 'text', content: '[XSS] Cross-site scripting' }],
      [{ type: 'text', content: '[xz-utils] Update to ' }, { type: 'strong' }],
      [{ type: 'text', content: '[CSRF] Forged requests' }],
    ])
  })

  it('still shows a checkbox while the marker is being typed', () => {
    expect(parseItems('- [x', false)).toMatchObject([[{ type: 'checkbox_input', checked: true }]])
  })
})
