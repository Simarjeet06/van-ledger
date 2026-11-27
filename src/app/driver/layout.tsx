import { AppHeader } from "@/components/app-header";
import { requireRole } from "@/lib/auth";

export default async function DriverLayout({ children }: LayoutProps<"/driver">) {
  const profile = await requireRole("driver");
  return (
    <>
      <AppHeader profile={profile} home="/driver" />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">{children}</main>
    </>
  );
}
