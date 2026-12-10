"use client";

import { Button } from "@/components/ui/button";
import { RefreshCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const RefreshButton = ({ intervalInMs, buttonText }) => {
  const router = useRouter();

  // Periodic refresh every 100ms
  /* useEffect(() => {
    const intervalId = setInterval(() => {
      router.refresh();
    }, intervalInMs);

    return () => clearInterval(intervalId); // Cleanup interval on component unmount
  }, [router]); */

  return (
    <Button
      onClick={() => {
        router.refresh();
      }}
      className="group"
    >
      <RefreshCcw className="group-active:rotate-180 transition ease-in" />
      {buttonText || "Refresh"}
    </Button>
  );
};

export default RefreshButton;
