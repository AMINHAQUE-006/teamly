"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { EnableNotificationDialog } from "@/components/dialogs/EnableNotificationDialog";
import UserDashboardLoader from "@/components/loaders/UserDashboard";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getGreetingMessage } from "@/utils/userUtility";
import { getEmployeeIdByUid } from "@/utils/getEmployeeIdByUid";
import { CalendarPlus, IdCard } from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const [isNotificationDialogOpen, setIsNotificationDialogOpen] =
    useState(false);
  const { currentUser, loading } = useAuth();

  if (loading) return <UserDashboardLoader />;

  const employeeId = currentUser?.uid?.includes("-")
    ? getEmployeeIdByUid(currentUser.uid)
    : currentUser?.uid;

  return (
    <main className="container px-4 py-12 pb-36 w-full space-y-8">
      <section>
        <h1 className="text-3xl font-semibold">
          {getGreetingMessage(currentUser?.displayName)}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Manage your leave requests and employee profile.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/dashboard/leave">
              <CalendarPlus /> Apply for Leave
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/id">
              <IdCard /> My ID Card
            </Link>
          </Button>
        </div>
      </section>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>My Profile</CardTitle>
          <CardDescription>Employee account details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="font-medium">{currentUser?.displayName || "Employee"}</p>
          {employeeId && <p className="text-muted-foreground">{employeeId}</p>}
          {currentUser?.email && (
            <p className="text-muted-foreground">{currentUser.email}</p>
          )}
          {currentUser?.phoneNumber && (
            <p className="text-muted-foreground">{currentUser.phoneNumber}</p>
          )}
        </CardContent>
      </Card>

      <EnableNotificationDialog
        open={isNotificationDialogOpen}
        setOpen={setIsNotificationDialogOpen}
        defaultOpen
        onDismiss={() => console.log("user dismissed")}
      />
    </main>
  );
}
