# Typography

Two families. **Mono carries identity** (IDs, paths, hashes, durations, eyebrows,
ledger rows, kbd, status). **UI carries narrative** (titles, body, nav labels, button
copy). The pairing is fixed.

The OpenType feature settings `ss01` and `cv11` are turned on globally — they are the
two stylistic sets Inter Tight ships that affect punctuation density and the ampersand
shape. Set once on `<body>` in the library's `styles.css`; no per-component opt-in.

Document entries use 13px titles over 11px muted metadata. See [ChatResource](/chat/chat-resource/) for the wrapping layout and shared slots.

Use tabular figures for changing measurements. Keep the units with the
label and put the column names above the readings so the decimal places
stay aligned. See [Number Pair](/components/number-pair/).
