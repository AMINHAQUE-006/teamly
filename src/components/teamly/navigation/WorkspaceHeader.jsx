import { SidebarTrigger } from "@/components/ui/sidebar";

export default function WorkspaceHeader({ title = "Workspace", mobileTrigger }) {
  return (
    <header className="flex min-h-15 items-center gap-2 border-b bg-background px-4 md:px-6">
      <SidebarTrigger
        ref={mobileTrigger}
        className="size-11 shrink-0 rounded-[4px] border-0 bg-transparent shadow-none md:hidden"
      />
      <p className="truncate text-sm font-semibold">{title}</p>
    </header>
  );
}
