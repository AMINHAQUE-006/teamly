import Link from "next/link";
import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/authContext";
import { ROLES } from "@/lib/rbac.mjs";
import { PrivateImage } from "../shared";
import { isActiveRoute, sidebarItemClass } from "./navigation-config";

export default function SidebarUser({ user, profile, pathname }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const { logout } = useAuth();
  const router = useRouter();
  const name = user.name || user.email || "Account";
  const detail = user.email || ROLES[user.role]?.label;
  const initials = name.trim().split(/\s+/).slice(0, 2)
    .map((word) => word[0]).join("").toUpperCase();
  const ProfileIcon = profile?.icon;
  const isProfile = Boolean(profile && isActiveRoute(pathname, profile.href));

  async function signOut() {
    try {
      await logout();
      router.replace("/auth/login");
    } catch {
      toast.error("Unable to sign out. Please try again.");
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              type="button"
              aria-label={`Account menu for ${name}`}
              isActive={isProfile}
              tooltip="Account menu"
              className={`${sidebarItemClass} h-12 gap-2.5 px-2 group-data-[collapsible=icon]:p-0!`}
            >
              <Avatar className="size-8" aria-hidden="true">
                <AvatarFallback className="bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                  {initials}
                </AvatarFallback>
                <span className="absolute inset-0 [&>img]:size-full">
                  <PrivateImage key={user.profileFileId} fileId={user.profileFileId} alt="" size={32} />
                </span>
              </Avatar>
              <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                <span className="block truncate text-sm font-medium">{name}</span>
                {detail && <span className="block truncate text-xs opacity-75">{detail}</span>}
              </div>
              <ChevronDown aria-hidden="true" className="opacity-75 group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align={isMobile ? "start" : "end"}
            side={isMobile ? "top" : "right"}
            className="min-w-44 rounded-lg"
          >
            {profile && (
              <>
                <DropdownMenuItem asChild className="min-h-11 md:min-h-9">
                  <Link
                    href={profile.href}
                    aria-current={isProfile ? "page" : undefined}
                    onNavigate={() => setOpenMobile(false)}
                  >
                    <ProfileIcon aria-hidden="true" />
                    {profile.label}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem onSelect={signOut} className="min-h-11 md:min-h-9">
              <LogOut aria-hidden="true" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
