import { cookies } from "next/headers";
import Shell from "@/components/teamly/Shell";
import { SIDEBAR_COOKIE_NAME, sidebarDefaultOpen } from "@/lib/sidebar-state";

export default async function WorkspaceLayout({ children }) {
  const cookieStore = await cookies();
  const defaultOpen = sidebarDefaultOpen(cookieStore.get(SIDEBAR_COOKIE_NAME)?.value);
  return <Shell defaultOpen={defaultOpen}>{children}</Shell>;
}
