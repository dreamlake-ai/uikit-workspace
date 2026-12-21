import { useState } from "react";
import { ChatContent } from "@dreamlake/uikit";

/** A host must authorize its own file binding before offering a preview action.
 * The inline callback is intentionally fresh on each render; the preview button
 * stays mounted and focused when this demonstration updates its status. */
export function ArchiveContentSpec() {
  const [preview, setPreview] = useState(false);
  return (
    <div className="space-y-2">
      <ChatContent
        text="Saved report: [output](file:///workspace/report.txt)."
        renderLink={(href, label) =>
          href === "file:///workspace/report.txt" ? (
            <button
              type="button"
              className="underline"
              onClick={() => setPreview(true)}
            >
              {label}
            </button>
          ) : undefined
        }
      />
      {preview && (
        <p role="status">Local demonstration only — no file was read.</p>
      )}
    </div>
  );
}
