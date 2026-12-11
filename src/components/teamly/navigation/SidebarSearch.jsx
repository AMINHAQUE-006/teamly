import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { isKeyboardShortcut } from "@/lib/keyboard";
import { matchNavigationLabel, sidebarItemClass } from "./navigation-config";

export default function SidebarSearch({ children, items, mobileTrigger }) {
  const [open, setOpen] = useState(false);
  const searchTrigger = useRef(null);
  const shortcutOrigin = useRef(null);
  const input = useRef(null);
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const router = useRouter();
  const searchInSidebar = !isMobile || openMobile;

  useEffect(() => {
    function onKeyDown(event) {
      if (!open && isKeyboardShortcut(event, "k")) {
        event.preventDefault();
        shortcutOrigin.current = document.activeElement;
        setOpen(true);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function renderDialog(trigger) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        {trigger}
        <DialogContent
          className="gap-0 overflow-hidden rounded-lg p-0"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const origin = shortcutOrigin.current;
            shortcutOrigin.current = null;
            const target = origin !== document.body && origin?.getClientRects().length
              ? origin
              : searchTrigger.current ?? mobileTrigger.current;
            target?.focus();
          }}
        >
          <DialogTitle className="sr-only">Search navigation</DialogTitle>
          <DialogDescription className="sr-only">
            Search your workspace pages. Use the arrow keys to select a result and Enter to open it.
          </DialogDescription>
          <Command filter={matchNavigationLabel} label="Workspace pages">
            <CommandInput ref={input} placeholder="Search navigation…" className="h-12 pr-8" />
            <CommandList className="p-1">
              <CommandEmpty>No matching pages.</CommandEmpty>
              {items.map(({ href, label, icon: Icon }) => (
                <CommandItem
                  key={href}
                  value={label}
                  onSelect={() => {
                    setOpen(false);
                    setOpenMobile(false);
                    router.push(href);
                  }}
                  className="min-h-10"
                >
                  <Icon aria-hidden="true" />
                  {label}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      {children(searchInSidebar && renderDialog(
        <DialogTrigger asChild>
          <SidebarMenuButton
            ref={searchTrigger}
            type="button"
            aria-label="Search navigation"
            aria-keyshortcuts="Control+K Meta+K"
            tooltip="Search navigation"
            className={`${sidebarItemClass} bg-background ring-1 ring-inset ring-sidebar-border group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:ring-0 group-data-[collapsible=icon]:focus-visible:ring-2 group-data-[collapsible=icon]:focus-visible:ring-sidebar-ring`}
          >
            <Search aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">Search navigation</span>
          </SidebarMenuButton>
        </DialogTrigger>,
      ))}
      {!searchInSidebar && renderDialog()}
    </>
  );
}
