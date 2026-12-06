import { describe, expect, it } from 'vitest'
import { commentAuthorAvatar, commentAuthorInitial, commentAuthorLabel } from '../app/utils/comment-author'

describe('the author of a comment in the moderation list', () => {
  it.each([
    ['reader', false, 'Reader'],
    ['reader', true, 'Staff'],
    ['account', false, 'Account'],
    ['account', true, 'Staff'],
    ['guest', false, 'Guest'],
    // A guest is never staff, whatever the row says.
    ['guest', true, 'Guest'],
  ] as const)('labels a %s (staff: %s) as %s', (kind, isStaff, label) => {
    expect(commentAuthorLabel({ kind, isStaff })).toBe(label)
  })

  it.each([
    ['Ada Reader', 'A'],
    ['  filip', 'F'],
    ['émile', 'É'],
    ['"Quoted" name', 'Q'],
    ['42 is a name', '4'],
    ['日本', '日'],
    ['😀 Smile', 'S'],
    ['😀', '?'],
    ['   ', '?'],
    ['', '?'],
    [null, '?'],
    [undefined, '?'],
  ])('takes the initial of %j as %s', (name, initial) => {
    expect(commentAuthorInitial(name)).toBe(initial)
  })

  it.each([
    ['https://img.example/ada.png', 'https://img.example/ada.png'],
    ['  HTTPS://img.example/ada.png ', 'HTTPS://img.example/ada.png'],
    ['http://img.example/ada.png', null],
    ['javascript:alert(1)', null],
    ['data:image/svg+xml,<svg/>', null],
    ['//img.example/ada.png', null],
    ['', null],
    [null, null],
  ])('shows the avatar %j as %j', (avatarUrl, shown) => {
    expect(commentAuthorAvatar({ avatarUrl })).toBe(shown)
  })
})
