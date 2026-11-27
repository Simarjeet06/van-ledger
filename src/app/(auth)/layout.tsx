import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="relative mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
      {/* soft glow behind the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/4 -z-10 mx-auto h-64 w-64 rounded-full bg-accent/20 blur-3xl"
      />
      <div className="mb-8 flex flex-col items-center text-center">
        <Logo size={52} />
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-fg">Van Ledger</h1>
        <p className="mt-1 text-sm text-muted">Daily van expenses and earnings</p>
      </div>
      <div className="rounded-2xl border border-line bg-surface/90 p-6 shadow-xl shadow-black/40 backdrop-blur">
        {children}
      </div>
    </main>
  );
}
