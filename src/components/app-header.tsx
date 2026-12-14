import Link from "next/link";
import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import type { Profile } from "@/lib/auth";

// Dark band across the top of every signed-in page.
export function AppHeader({ profile, home }: { profile: Profile; home: string }) {
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href={home} className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight">
          <Logo size={34} />
          Van Ledger
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-[15px] text-ink-fg sm:inline">{profile.full_name.split(" ")[0]}</span>
          <form action={logout}>
            <button className="flex min-h-11 items-center rounded-xl border border-white/35 px-3.5 text-[15px] font-medium transition-colors hover:bg-white/10">
              Log out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
