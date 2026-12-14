import { AppHeader } from "@/components/app-header";
import { requireRole } from "@/lib/auth";

// Pages draw their own dark band under the header, then a content column.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const profile = await requireRole("admin");
  return (
    <>
      <AppHeader profile={profile} home="/admin" />
      <main className="flex w-full flex-1 flex-col">{children}</main>
    </>
  );
}
