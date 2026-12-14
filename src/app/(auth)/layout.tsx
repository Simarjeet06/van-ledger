import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="bg-ink px-6 pt-14 pb-8 text-white">
        <div className="mx-auto max-w-sm">
          <Logo size={52} />
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">Van Ledger</h1>
          <p className="mt-2 text-lg text-ink-fg">The van&apos;s daily register: expenses, payments and salaries.</p>
        </div>
      </div>
      <main className="mx-auto w-full max-w-sm flex-1 px-6 py-7">{children}</main>
    </div>
  );
}
