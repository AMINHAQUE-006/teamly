"use client";

import { useState, useEffect } from "react";

import UserIdCard from "@/components/UserIdCard";

import { getAuthToken } from "@/utils/clientCookieManagement";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { getGreetingMessage } from "@/utils/userUtility";
import { useAuth } from "@/contexts/authContext";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastAction } from "@radix-ui/react-toast";

const EmployeeIdCardPage = () => {
  const [userData, setUserData] = useState(null);

  const [userLoading, setUserLoading] = useState(true);

  const { currentUser, loading } = useAuth();
  const { toast } = useToast();

  // Reusable fetch function to get counts data
  async function fetchUserData() {
    setUserLoading(true);
    const authToken = getAuthToken();

    try {
      const res = await fetch(
        `/api/v0/admin/users?employeeId=${currentUser?.uid
          ?.split("-")
          ?.slice(1)
          ?.join("-")}`,
        {
          method: "GET",
          cache: "no-store",
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch counts data");
      }

      setUserData(data.user);
    } catch (error) {
      toast({
        title: "Oops",
        description:
          error.message || "Something went wrong while fetching counts data.",
        action: (
          <ToastAction altText="Try again" onClick={() => fetchUserData()}>
            Try again
          </ToastAction>
        ),
        variant: "destructive",
      });
    } finally {
      setUserLoading(false);
    }
  }

  useEffect(() => {
    if (!loading && currentUser) fetchUserData();
  }, [loading, currentUser]);

  // Show static content immediately while data is loading
  if (loading) {
    return (
      <>
        <section className="container px-4 ffcicjc mt-12">
          <h1>{getGreetingMessage("")}</h1>
          <h2 className="text-sm text-chart-2 italic">
            Your employee ID card
          </h2>
          <hr className="w-full mt-6" />
        </section>

        <Skeleton className="mt-12 max-w-80 w-full aspect-[1/1.59259259] flex flex-col items-end justify-between" />
      </>
    ); // Show loader for authentication and user data
  }

  return (
    <>
      {/* Greeting section (no data dependency) */}
      <section className="container px-4 ffcicjc mt-12">
        <h1>{getGreetingMessage(currentUser?.displayName)}</h1>
        <h2 className="text-sm text-chart-2 italic">Your employee ID card</h2>
        <hr className="w-full mt-6" />
      </section>

      {/* Stats Cards: Show counts immediately if available */}
      <section className={`container w-full px-4 ffcicjc gap-6 mt-12`}>
        {userLoading ? (
          <>
            <Skeleton className="max-w-80 w-full aspect-[1/1.59259259] flex flex-col items-end justify-between" />
          </>
        ) : userData ? (
          <UserIdCard employee={userData} />
        ) : (
          <div className="ffcicjc gap-6 py-6 border-b w-full">
            <p className="text-destructive">Failed to load your id card</p>
            <Button onClick={() => fetchUserData()}>Show Id Card</Button>
          </div>
        )}
      </section>
    </>
  );
};

export default EmployeeIdCardPage;
