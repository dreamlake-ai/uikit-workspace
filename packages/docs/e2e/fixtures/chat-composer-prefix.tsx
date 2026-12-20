import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ChatComposer } from "../../../uikit/src/components/Chat/ChatComposer";
import "../../../uikit/src/styles.css";

function PrefixFixture() {
  const [value, setValue] = useState("Short draft");
  return (
    <main style={{ width: "min(560px, calc(100vw - 32px))", margin: 16 }}>
      <style>{`textarea { field-sizing: content; min-height: 84px; max-height: 160px; }`}</style>
      <ChatComposer
        value={value}
        onValueChange={setValue}
        context={<span>fortyfive</span>}
        contextPlacement="first-line"
        nativeFieldSizing
      />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<PrefixFixture />);
