import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/sidebars/admin-sidebar";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { House } from "lucide-react";
// import Link from "next/link";

export default async function Layout({ children }) {
  return (
    <SidebarProvider>
      <AppSidebar className="ffcicjc" />
      <main className="relative w-full ffcicjs pb-20 sm:pb-0">
        <header className="hidden bg-background backdrop-blur-sm text-foreground sticky top-0 z-50 sm:flex items-center justify-center text-sm w-full h-16 border-b">
          <nav className="container px-4">
            <div className="flex justify-between items-center">
              <SidebarTrigger
                variant="secondary"
                size="default"
                className="w-auto h-9 px-4 py-2"
              />
              <div className="flex items-center gap-4">
                <Link href={"/admin/dashboard"} passHref>
                  <Button variant="secondary" size="default">
                    <House /> Dashboard
                  </Button>
                </Link>
              </div>
            </div>
          </nav>
        </header>
        {children} {/* Render children pages */}
        <header className="bg-background backdrop-blur-sm text-foreground fixed bottom-0 sm:sticky sm:top-0 flex sm:hidden items-center justify-center border-b text-sm w-full h-16 border-t">
          <nav className="container px-4 flex flex-row items-center bottom-0 justify-evenly gap-8 w-fit">
            <Link href={"/admin/dashboard"} passHref>
              <Button variant="secondary" size="default">
                <House />
              </Button>
            </Link>
            <SidebarTrigger
              variant="secondary"
              size="default"
              className="w-auto h-9 px-4 py-2"
            />
          </nav>
        </header>
      </main>
    </SidebarProvider>
  );
}
