import { describe, expect, it } from 'vitest'
import { getMarkdown, parseMarkdownToStructure } from '../src'

/** The inline nodes of every list item. */
function parseItems(source: string, final: boolean): any[][] {
  const [list] = parseMarkdownToStructure(source, getMarkdown('list-item-bracket-text'), { final }) as any[]
  return list.items.map((item: any) => item.children[0].children)
}

describe.each([true, false])('list items that start with a bracket (final: %s)', (final) => {
  it('keeps the text when it only starts with an x', () => {
    expect(parseItems('- [XSS] Cross-site scripting\n- [xz-utils] Update to **5.6.2**\n- [CSRF] Forged requests', final)).toMatchObject([
      [{ type: 'text', content: '[XSS] Cross-site scripting' }],
      [{ type: 'text', content: '[xz-utils] Update to ' }, { type: 'strong' }],
      [{ type: 'text', content: '[CSRF] Forged requests' }],
    ])
  })

  it('still shows a checkbox for a task', () => {
    const boxes = parseItems('- [x] Done\n- [X] Done too\n- [ ] Open', final).map(([box]) => [box.type, box.checked])
    expect(boxes).toEqual([['checkbox_input', true], ['checkbox_input', true], ['checkbox_input', false]])
  })
})

it('still shows a checkbox while the marker is being typed', () => {
  expect(parseItems('- [x', false)).toMatchObject([[{ type: 'checkbox_input', checked: true }]])
})
