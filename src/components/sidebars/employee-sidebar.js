"use client";

import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { House, CalendarDays } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const navigationItems = [
  { href: "/dashboard", label: "Dashboard", icon: House },
  { href: "/dashboard/leave", label: "Leave", icon: CalendarDays },
];

export function AppSidebar() {
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarContent>
        <Link
          prefetch
          onClick={() => setOpenMobile(false)}
          href="/"
          className="border-b flex items-center justify-between w-full"
        >
          <Image
            src="/icon.png"
            height={63}
            width={63}
            priority
            alt="Attend QR"
            className="object-contain rounded-md"
          />
          <SidebarGroupLabel className="uppercase font-bold ffcicjc text-base mr-2">
            Attend QR
          </SidebarGroupLabel>
        </Link>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map(({ href, label, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton asChild>
                    <Link
                      prefetch
                      onClick={() => setOpenMobile(false)}
                      href={href}
                    >
                      <Icon />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
