import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from "@/components/ui/sidebar";
import SidebarBrand from "./SidebarBrand";
import SidebarNavigation from "./SidebarNavigation";
import SidebarUser from "./SidebarUser";

export default function AppSidebar({
  currentUser,
  groups,
  profile,
  pathname,
  logoFileId,
  mobileTrigger,
  searchTrigger,
}) {
  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      side="left"
      className="border-sidebar-border [--sidebar-item-height:2.5rem] [--sidebar-item-radius:4px] [--sidebar-icon-size:18px] [--sidebar-menu-icon-button-size:var(--sidebar-item-height)]"
      mobileTriggerRef={mobileTrigger}
    >
      <SidebarHeader className="shrink-0 gap-0 p-0">
        <SidebarBrand logoFileId={logoFileId} />
        <div className="px-2 pt-3">{searchTrigger}</div>
      </SidebarHeader>
      <SidebarContent className="overscroll-contain [scrollbar-width:thin] group-data-[collapsible=icon]:overflow-y-auto">
        <SidebarNavigation groups={groups} pathname={pathname} />
      </SidebarContent>
      <SidebarFooter className="shrink-0 border-t border-sidebar-border">
        <SidebarUser user={currentUser} profile={profile} pathname={pathname} />
      </SidebarFooter>
    </Sidebar>
  );
}
