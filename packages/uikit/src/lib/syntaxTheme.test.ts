import { describe, expect, it } from 'vitest'
import { syntaxTokenClasses } from './syntaxTheme'

describe('source-mapped syntax inheritance', () => {
  it('keeps a child keyword inside a template string pink, not green', () => {
    expect(syntaxTokenClasses([['hljs-string'], ['hljs-subst'], ['hljs-keyword']])).toContain(
      'uikit-syntax-keyword'
    )
  })
  it('inherits string color through unstyled substitutions', () => {
    expect(syntaxTokenClasses([['hljs-string'], ['hljs-subst']])).toContain('uikit-syntax-string')
  })
  it('preserves comment emphasis while giving a nested tag its own color', () => {
    const classes = syntaxTokenClasses([['hljs-comment'], ['hljs-doctag']])
    expect(classes).toContain('hljs-comment')
    expect(classes).toContain('uikit-syntax-keyword')
  })
  it('honors the more specific legacy class-title rule', () => {
    expect(syntaxTokenClasses([['hljs-class'], ['hljs-title']])).toContain('uikit-syntax-literal')
    expect(syntaxTokenClasses([['hljs-title', 'class_']])).toContain('uikit-syntax-variable')
  })
})
