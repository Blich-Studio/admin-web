// What the gateway's admin moderation list says about the author of a comment:
// the kind, a name, an avatar and the staff marker. Never an email or an id.
export type CommentAuthorKind = 'account' | 'reader' | 'guest'

export interface CommentAuthor {
  kind: CommentAuthorKind
  displayName: string
  avatarUrl: string | null
  isStaff: boolean
}

export type CommentAuthorLabel = 'Reader' | 'Guest' | 'Staff' | 'Account'

/**
 * The word shown beside the name. A reader or an account that the gateway
 * recognises as staff is Staff; a guest is always a guest.
 */
export function commentAuthorLabel(author: Pick<CommentAuthor, 'kind' | 'isStaff'>): CommentAuthorLabel {
  if (author.kind === 'guest') return 'Guest'
  if (author.isStaff) return 'Staff'
  return author.kind === 'reader' ? 'Reader' : 'Account'
}

/** The letter shown in place of an avatar: the first letter or digit of the name. */
export function commentAuthorInitial(displayName: string | null | undefined): string {
  const first = (displayName ?? '').match(/[\p{L}\p{N}]/u)?.[0]
  return first ? first.toLocaleUpperCase() : '?'
}

/** An avatar is shown only from an https address; anything else falls back to the initial. */
export function commentAuthorAvatar(author: Pick<CommentAuthor, 'avatarUrl'>): string | null {
  const url = author.avatarUrl?.trim()
  return url && /^https:\/\//i.test(url) ? url : null
}
