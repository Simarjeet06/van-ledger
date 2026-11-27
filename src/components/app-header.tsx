import Link from "next/link";
import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import type { Profile } from "@/lib/auth";
import { SHIFT_LABELS } from "@/lib/constants";

export function AppHeader({ profile, home }: { profile: Profile; home: string }) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href={home} className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-fg">
          <Logo size={32} />
          Van Ledger
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-right leading-tight text-muted">
            <span className="block font-medium text-fg">@{profile.username}</span>
            {profile.shift ? `${SHIFT_LABELS[profile.shift]} shift` : "Admin"}
          </span>
          <form action={logout}>
            <button className="rounded-lg border border-line-strong px-3 py-2 font-medium text-muted transition-colors hover:bg-raised hover:text-fg">
              Log out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
