import { syntaxHighlightCss } from '@dreamlake/uikit'

// A host with already-tokenized Markdown can share UIKit's syntax colors
// without mounting Monaco or changing its source-mapped DOM.
export function SyntaxSpec() {
  return (
    <div className="syntax-spec">
      <style>{syntaxHighlightCss('.syntax-spec')}</style>
      <pre>
        <code>
          <span className="hljs-comment"># One world, two policies</span>
          {'\n'}
          <span className="hljs-keyword">async def</span>{' '}
          <span className="hljs-title">step_world</span>
          {'(env, policies):\n    actions = '}
          <span className="hljs-keyword">await</span>
          {' gather(*policies)\n    '}
          <span className="hljs-keyword">return</span>
          {' env.step(actions)\n'}
        </code>
      </pre>
    </div>
  )
}
