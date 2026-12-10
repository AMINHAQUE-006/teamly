"use client";

import {
  BadgeAlert,
  BadgeCheck,
  Bell,
  BellRing,
  ChevronsUpDown,
  CreditCard,
  LogOut,
  Sparkles,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/authContext";
import { Button } from "@/components/ui/button";
import { redirect, usePathname } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { EnableNotificationDialog } from "./dialogs/EnableNotificationDialog";

export function NavUser({ tenantId }) {
  const pathname = usePathname();
  const { toast } = useToast();
  const { currentUser, loading, logout, getEmailVerficationEmail } = useAuth(); // Destructuring currentUser and loading from the context
  const [isNotificationDialogOpen, setIsNotificationDialogOpen] =
    useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const { isMobile, setOpenMobile } = useSidebar();

  useEffect(() => {
    if (typeof window !== "undefined" && isNotificationDialogOpen) {
      document.body.style.pointerEvents = "";
    }
  }, [isNotificationDialogOpen]);

  const clearBodyPointerLock = () => {
    if (typeof document === "undefined") return;
    document.body.style.pointerEvents = "";
  };

  const handleLogout = async () => {
    setIsUserMenuOpen(false);
    if (isMobile) setOpenMobile(false);
    clearBodyPointerLock();

    await new Promise((resolve) => requestAnimationFrame(resolve));

    try {
      await logout();
    } finally {
      clearBodyPointerLock();
      setTimeout(clearBodyPointerLock, 100);
    }
  };

  // If data is still loading, render skeletons for the avatar and currentUser info
  if (loading) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <Skeleton className="h-8 w-8 rounded-lg" />
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="ml-auto size-4" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
              side={isMobile ? "bottom" : "right"}
              align="end"
              sideOffset={4}
            >
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Skeleton className="h-8 w-8 rounded-lg" />
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem>
                  <Skeleton className="h-5 w-28" />
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem>
                  <Skeleton className="h-5 w-28" />
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Skeleton className="h-5 w-28" />
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Skeleton className="h-5 w-28" />
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Skeleton className="h-5 w-28" />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  // If the currentUser is null, show login button
  if (!currentUser) {
    redirect("/auth/login");
  }

  if (tenantId && tenantId !== currentUser?.tenantId) {
    redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/auth/login`);
  }

  const isValitUrl =
    currentUser?.accessLevel > 1
      ? pathname?.split("/")?.[1] === "admin"
      : pathname?.split("/")?.[1] === "dashboard";

  if (!isValitUrl) redirect("/auth/login");

  // Once the currentUser data is loaded, render the actual content
  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu open={isUserMenuOpen} onOpenChange={setIsUserMenuOpen}>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage
                    src={currentUser?.profileURL}
                    alt={currentUser?.displayName}
                  />
                  <AvatarFallback className="rounded-lg uppercase">
                    {currentUser?.displayName?.charAt(0) ||
                      currentUser?.email?.charAt(0) ||
                      "a"}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">
                    {currentUser?.displayName}
                  </span>
                  <span className="truncate text-xs">{currentUser?.email}</span>
                </div>
                <ChevronsUpDown className="ml-auto size-4" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
              side={isMobile ? "bottom" : "right"}
              align="end"
              sideOffset={4}
            >
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage
                      src={currentUser?.profileURL}
                      alt={currentUser?.displayName}
                    />
                    <AvatarFallback className="rounded-lg uppercase">
                      {currentUser?.displayName?.charAt(0) ||
                        currentUser?.email?.charAt(0) ||
                        "a"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">
                      {currentUser?.displayName}
                    </span>
                    <span className="truncate text-xs">
                      {currentUser?.email}
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={async () => {
                    try {
                      if (currentUser?.emailVerified) return;
                      await getEmailVerficationEmail();

                      toast({
                        variant: "success",
                        title: "Verification Email Sent",
                        description:
                          "Please check your inbox and verify your email.",
                      });
                    } catch (error) {
                      toast({
                        title: "Oops",
                        description: error.message || "Something went wrong.",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  {currentUser?.emailVerified ? (
                    <BadgeCheck />
                  ) : (
                    <BadgeAlert className="text-destructive" />
                  )}
                  {currentUser?.emailVerified
                    ? "Email verified"
                    : "Verify email"}
                </DropdownMenuItem>

                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => setIsNotificationDialogOpen(true)}
                >
                  <Sparkles className="animate-pulse text-" />
                  Notifications
                </DropdownMenuItem>
              </DropdownMenuGroup>

              {/* <DropdownMenuGroup>
                <DropdownMenuItem>
                  <Sparkles />
                  Upgrade to Pro
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator /> */}
              {/* <DropdownMenuGroup>
                <DropdownMenuItem>
                  <BadgeCheck />
                  Account
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <CreditCard />
                  Billing
                </DropdownMenuItem>
              </DropdownMenuGroup> */}
              <DropdownMenuSeparator />

              <DropdownMenuItem
                className="cursor-pointer"
                onClick={handleLogout}
              >
                <LogOut />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
      <EnableNotificationDialog
        open={isNotificationDialogOpen}
        setOpen={setIsNotificationDialogOpen}
        defaultOpen={true}
        onDismiss={() => console.log("user dismissed")}
      />
    </>
  );
}
