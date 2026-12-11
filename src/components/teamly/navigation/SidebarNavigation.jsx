import Link from "next/link";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { isActiveRoute, sidebarItemClass } from "./navigation-config";

export default function SidebarNavigation({ groups, pathname }) {
  const { setOpenMobile } = useSidebar();

  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-3 py-3">
      {groups.map(({ label, items }) => (
        <SidebarGroup key={label} className="px-2 py-0 group-data-[collapsible=icon]:px-1">
          <SidebarGroupLabel asChild className="h-6 px-3 text-[11px] group-data-[collapsible=icon]:sr-only group-data-[collapsible=icon]:mt-0">
            <h2>{label}</h2>
          </SidebarGroupLabel>
          <SidebarMenu className="gap-0.5">
            {items.map(({ href, label, icon: Icon }) => {
              const active = isActiveRoute(pathname, href);
              return (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    asChild
                    isActive={active}
                    tooltip={label}
                    className={`${sidebarItemClass} relative data-[active=true]:before:absolute data-[active=true]:before:inset-y-2 data-[active=true]:before:left-0 data-[active=true]:before:w-0.5 data-[active=true]:before:bg-current`}
                  >
                    <Link
                      href={href}
                      aria-label={label}
                      aria-current={active ? "page" : undefined}
                      onNavigate={() => setOpenMobile(false)}
                    >
                      <Icon aria-hidden="true" />
                      <span className="group-data-[collapsible=icon]:hidden">{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </nav>
  );
}
