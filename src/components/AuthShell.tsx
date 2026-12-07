import { Logo } from "./Logo";

export function AuthShell({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="pitch-lines bg-ink">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          <Logo />
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
          {sub && <p className="mt-1 mb-6 text-sm text-muted">{sub}</p>}
          {!sub && <div className="mb-6" />}
          {children}
        </div>
      </main>
    </div>
  );
}
