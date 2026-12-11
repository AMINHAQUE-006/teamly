import Link from "next/link";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { PrivateImage } from "../shared";

export default function SidebarBrand({ logoFileId }) {
  const { setOpenMobile } = useSidebar();

  return (
    <div className="flex min-h-15 items-center gap-2 border-b border-sidebar-border px-3 py-2 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1 group-data-[collapsible=icon]:px-1">
      <Link
        href="/dashboard"
        aria-label="Teamly dashboard"
        onNavigate={() => setOpenMobile(false)}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[var(--sidebar-item-radius)] outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring md:min-h-0 group-data-[collapsible=icon]:flex-none"
      >
        <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-[var(--sidebar-item-radius)] bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground" aria-hidden="true">
          T
          <span className="absolute inset-0 [&>img]:size-full">
            <PrivateImage key={logoFileId} fileId={logoFileId} alt="" size={32} />
          </span>
        </span>
        <span className="truncate text-lg leading-none font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
          Teamly
        </span>
      </Link>
      <SidebarTrigger className="hidden size-8 shrink-0 rounded-[var(--sidebar-item-radius)] border-0 bg-transparent text-sidebar-foreground shadow-none hover:bg-sidebar-accent focus-visible:ring-sidebar-ring md:inline-flex" />
    </div>
  );
}
