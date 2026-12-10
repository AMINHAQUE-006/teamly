"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { isFCMSupported } from "@/firebase/client";
import { requestFCMToken } from "@/utils/requestFCMToken";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { upsertFCMToken } from "@/services/notificationService";
import {
  // getFCMToken,
  setFCMToken,
} from "@/utils/clientCookieManagement";
import {
  getNotificationPrefs,
  setNotificationPrefs,
} from "@/utils/localStorageManagement";

const NOTIFICATION_RESHOW_GAP_IN_MS = 60 * 1000 * 60; // 60 minutes

const shouldShowNotificationPopup = () => {
  const { lastShown, decision } = getNotificationPrefs();
  const now = Date.now();

  if (decision === "accepted" || decision === "denied") return false;
  if (!lastShown) return true;

  const diffMs = now - lastShown;
  return diffMs >= NOTIFICATION_RESHOW_GAP_IN_MS;
};

const EnableNotificationDialog = ({
  open,
  setOpen,
  defaultOpen,
  onDismiss = () => {},
  className = "",
}) => {
  const { toast } = useToast();

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const checkPopup = () => {
      if (shouldShowNotificationPopup()) {
        setNotificationPrefs({ lastShown: Date.now() });
        setOpen(true);
      }
    };

    checkPopup();

    const interval = setInterval(() => {
      const { decision } = getNotificationPrefs();
      if (decision === "dismissed") {
        checkPopup();
      }
      if (["accepted", "denied"].includes(decision)) {
        clearInterval(interval); // stop loop permanently
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleEnableNotifications = async () => {
    setIsSubmitting(true);
    try {
      const supported = await isFCMSupported();
      if (!supported) {
        toast({
          title: "Oops 😬",
          description:
            "Notifications aren’t supported on this device. We tried.",
          variant: "destructive",
        });

        setNotificationPrefs({ decision: "denied" });
        setOpen(false);
        return;
      }

      const token = await requestFCMToken();

      if (!token) {
        toast({
          title: "Denied? 💔",
          description: "You said no. That hurts, but we respect it. (Kind of.)",
        });

        setNotificationPrefs({ decision: "denied" });
        setOpen(false);
        return;
      }

      const result = await upsertFCMToken({ fcmToken: token }); // save only if new or different
      setFCMToken(token);
      console.log("✅ FCM token stored: ", result);

      setNotificationPrefs({ decision: "accepted" });

      toast({
        title: "Welcome to the cool side 😎",
        description: "You’ll only get pinged when it matters. Pinky swear.",
      });

      setOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description:
          error?.message ??
          "Something went wrong while enabling notifications.",
        variant: "destructive",
      });
      console.error("Notification error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onOpenChange = (val) => {
    setOpen(val);
    if (!val) {
      const { decision } = getNotificationPrefs();
      if (!["accepted", "denied"].includes(decision)) {
        setNotificationPrefs({ decision: "dismissed" });
        onDismiss();
      }
    }
  };

  return (
    <Dialog
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={onOpenChange}
      className={className}
    >
      <DialogContent className="max-h-dvh md:max-h-[calc(100dvh-2rem)] overflow-y-auto text-center">
        <DialogHeader>
          <DialogTitle className="text-base">Notifications</DialogTitle>
          <DialogDescription className="text-xs">
            You're <em>this</em> close to being in the loop.
            <br />
            We won&apos;t spam. (Unless it&apos;s memes.)
          </DialogDescription>
        </DialogHeader>

        <div className="pt-4 grid grid-cols-2 gap-6 max-w-full">
          <Button
            onClick={() => {
              setOpen(false);
              setNotificationPrefs({ decision: "denied" });
            }}
            variant="outline"
          >
            Don't Show Again
          </Button>
          <Button disabled={isSubmitting} onClick={handleEnableNotifications}>
            <span className={isSubmitting ? "animate-pulse" : ""}>✨</span>
            {isSubmitting ? "Enabling..." : "Enable Notifications"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Not enabling them? That&apos;s cool. Just don&apos;t blame us for FOMO
          later.
        </p>
      </DialogContent>
    </Dialog>
  );
};

export { EnableNotificationDialog };
