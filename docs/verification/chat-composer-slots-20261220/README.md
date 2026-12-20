# ChatComposer named slots

Same component-sized clip at a 390 px viewport in light theme. `390-light-before.png` comes from UIKit `origin/main` at `4c84c508`, with the legacy composer layout. `390-light-after.png` comes from this branch, with named slots. The baseline keeps model and usage in the toolbar and attachment/history in the old action row; the new layout uses translucent eyebrow pills and a compact footer. The composer fieldset shrinks from 191px to 174px while the input and expand control remain separate.

Additional controlled Playwright captures of the dedicated `/chat/chat-composer-slots/` specimen: 390 px and 1194 px in light and dark themes. The eyebrow remains visible above the textarea and does not overlap the reserved top-right expand control or draft text.
