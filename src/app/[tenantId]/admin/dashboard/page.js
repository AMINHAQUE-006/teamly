"use client";

import AdminDashboardLoader from "@/components/loaders/AdminDashboard";
import { useAuth } from "@/contexts/authContext";
import { getGreetingMessage } from "@/utils/userUtility";
import { CalendarCheck, IdCard, Users, WalletCards } from "lucide-react";
import Link from "next/link";

const dashboardLinks = [
  {
    href: "/admin/dashboard/users",
    title: "Employees",
    description: "Create, update, and manage employee records.",
    icon: Users,
  },
  {
    href: "/admin/dashboard/leave",
    title: "Leave Requests",
    description: "Review and respond to employee leave applications.",
    icon: CalendarCheck,
  },
  {
    href: "/admin/dashboard/manage-leave",
    title: "Leave Balances",
    description: "Review allocations and manage employee leave balances.",
    icon: WalletCards,
  },
  {
    href: "/admin/dashboard/id",
    title: "My ID Card",
    description: "View and print your employee ID card.",
    icon: IdCard,
  },
];

export default function DashboardPage() {
  const { currentUser, loading } = useAuth();

  if (loading) return <AdminDashboardLoader />;

  return (
    <main className="container px-4 py-12 w-full space-y-8">
      <section>
        <h1 className="text-3xl font-semibold">
          {getGreetingMessage(currentUser?.displayName)}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Manage your employees and leave requests.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardLinks.map(({ href, title, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="rounded-xl border bg-card p-6 transition-colors hover:bg-accent/50"
          >
            <div className="flex items-center gap-3">
              <Icon className="size-5 text-primary" />
              <h2 className="font-semibold">{title}</h2>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{description}</p>
          </Link>
        ))}
      </section>
    </main>
  );
}
