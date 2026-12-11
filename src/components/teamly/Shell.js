"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/authContext";
import { api } from "@/lib/api/client";
import { hasPermission, NAVIGATION } from "@/lib/rbac.mjs";
import AppSidebar from "./navigation/AppSidebar";
import SidebarSearch from "./navigation/SidebarSearch";
import WorkspaceHeader from "./navigation/WorkspaceHeader";
import { isActiveRoute, workspaceNavigation } from "./navigation/navigation-config";

export default function Shell({ children, defaultOpen }) {
  const { currentUser, loading, error } = useAuth();
  const settings = useQuery({
    queryKey: ["settings", {}],
    queryFn: ({ signal }) => api("settings", { signal }),
    enabled: Boolean(currentUser),
  });
  const router = useRouter();
  const pathname = usePathname();
  const mobileTrigger = useRef(null);

  useEffect(() => {
    if (!loading && !currentUser) router.replace("/auth/login");
  }, [loading, currentUser, router]);

  if (loading || !currentUser) {
    return (
      <main className="p-8" role="status">
        {error || "Loading your workspace..."}
      </main>
    );
  }

  const { groups, profile, items } = workspaceNavigation(currentUser);
  const routePermission = NAVIGATION.find(([route]) =>
    isActiveRoute(pathname, `/${route}`),
  )?.[2];
  const allowed =
    !routePermission || hasPermission(currentUser, routePermission);
  const title = items.find(({ href }) => isActiveRoute(pathname, href))?.label;

  return (
    <SidebarProvider
      defaultOpen={defaultOpen}
      style={{
        "--sidebar-width": "15rem",
        "--sidebar-width-icon": "4rem",
      }}
    >
      <SidebarSearch items={items} mobileTrigger={mobileTrigger}>
        {(searchTrigger) => (
          <AppSidebar
            currentUser={currentUser}
            groups={groups}
            profile={profile}
            pathname={pathname}
            logoFileId={settings.data?.logoFileId}
            mobileTrigger={mobileTrigger}
            searchTrigger={searchTrigger}
          />
        )}
      </SidebarSearch>

      <SidebarInset className="min-w-0">
        <WorkspaceHeader title={title} mobileTrigger={mobileTrigger} />
        <div className="min-w-0 flex-1 overflow-x-auto p-4 md:p-6">
          {allowed ? children : (
            <p role="alert">You do not have access to this page.</p>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
