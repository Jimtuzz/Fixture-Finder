"use client";
import { useState } from "react";
import { btn, cx, input } from "@/components/ui";

export function CopyLink({ url, mailto }: { url: string; mailto?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} className={cx(input, "font-mono text-xs")} aria-label="Invite link" />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btn.primary}
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        {mailto && (
          <a href={mailto} className={btn.secondary}>
            Email it
          </a>
        )}
      </div>
    </div>
  );
}
