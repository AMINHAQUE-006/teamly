import {
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarHeart,
  ChartPie,
  ClipboardList,
  LayoutDashboard,
  Settings,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { navigationFor } from "../../../lib/rbac.mjs";

const groupConfig = [
  {
    label: "Workspace",
    routes: [
      ["dashboard", LayoutDashboard],
      ["intelligence", Sparkles],
      ["employees", Users],
      ["departments", Building2],
    ],
  },
  {
    label: "Leave Management",
    routes: [
      ["requests", ClipboardList],
      ["balances", ChartPie],
      ["leave", CalendarCheck],
      ["calendar", CalendarDays, "Team Calendar"],
      ["holidays", CalendarHeart],
    ],
  },
  {
    label: "Preferences",
    routes: [
      ["notifications", Bell],
      ["settings", Settings],
    ],
  },
];

export const sidebarItemClass =
  "h-[var(--sidebar-item-height)] gap-3 rounded-[var(--sidebar-item-radius)] px-3 font-normal duration-200 hover:bg-sidebar-accent/55 data-[active=true]:hover:bg-sidebar-accent focus-visible:ring-inset motion-reduce:transition-none group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:justify-center [&>svg]:size-[var(--sidebar-icon-size)] max-md:min-h-11";

export function workspaceNavigation(user) {
  const authorized = new Map(navigationFor(user));
  const groups = groupConfig.map(({ label, routes }) => ({
    label,
    items: routes
      .filter(([route]) => authorized.has(route))
      .map(([route, icon, override]) => ({
        href: `/${route}`,
        label: override ?? authorized.get(route),
        icon,
      })),
  })).filter(({ items }) => items.length > 0);

  const profile = authorized.has("profile")
    ? { href: "/profile", label: authorized.get("profile"), icon: UserRound }
    : undefined;
  const items = groups.flatMap((group) => group.items);
  if (profile) items.push(profile);

  return { groups, profile, items };
}

export function isActiveRoute(pathname, href) {
  return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
}

export function matchNavigationLabel(label, query) {
  const normalizedLabel = label.toLowerCase();
  return Number(query.trim().toLowerCase().split(/\s+/).every(
    (word) => normalizedLabel.includes(word),
  ));
}
