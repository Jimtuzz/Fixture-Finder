"use client";
import { btn } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <h1 className="font-display text-2xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-muted">{error.message || "Please try again."}</p>
      <button onClick={reset} className={btn.primary}>
        Try again
      </button>
    </div>
  );
}
