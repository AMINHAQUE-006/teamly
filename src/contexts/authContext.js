"use client";
import {
  auth,
  isFCMSupported,
  // isFCMSupported
} from "@/firebase/client";
import { createContext, useContext, useEffect, useState } from "react";
import {
  setAuthToken,
  removeAuthToken,
  removeFCMToken,
} from "@/utils/clientCookieManagement";
import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import { removeUserPreferences } from "@/utils/localStorageManagement";
import { initForegroundNotifications } from "@/utils/fcmListener";
// import { requestFCMToken } from "@/utils/requestFCMToken";
// import { upsertFCMToken } from "@/services/notificationService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Helper: Update user with claims
  const updateUserWithClaims = async (user) => {
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const tokenResult = await user.getIdTokenResult();
      const { claims } = tokenResult;

      setAuthToken(token);

      setCurrentUser({
        ...user,
        accessLevel: claims?.accessLevel,
        tenantId: claims?.tenantId,
      });
    } catch (error) {
      console.error("Error fetching user claims:", error);
      setCurrentUser(null);
    }
  };

  // Listen to token changes
  useEffect(() => {
    if (!auth) return;

    const unsubscribe = auth.onIdTokenChanged(async (user) => {
      setLoading(true);
      if (!user) {
        removeAuthToken();
        removeFCMToken();
        removeUserPreferences();
        setCurrentUser(null);
        setLoading(false);
        return;
      }

      await updateUserWithClaims(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Refresh token when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState === "visible" && auth?.currentUser) {
        try {
          await auth.currentUser.getIdToken(true); // force refresh
          console.log("Token refreshed on tab visibility");
        } catch (err) {
          console.error("Token refresh error on visibility:", err);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  // Optional: Refresh token every 30 min if tab is active
  useEffect(() => {
    const interval = setInterval(async () => {
      if (document.visibilityState === "visible" && auth?.currentUser) {
        try {
          await auth.currentUser.getIdToken(true);
          console.log("Token refreshed on interval");
        } catch (err) {
          console.error("Interval token refresh error:", err);
        }
      }
    }, 30 * 60 * 1000); // 30 minutes

    return () => clearInterval(interval);
  }, []);

  // Runs when currentUser is updated
  useEffect(() => {
    if (!currentUser) return;

    const runNotificationSetup = async () => {
      const supported = await isFCMSupported();
      if (supported) initForegroundNotifications();
    };

    runNotificationSetup();
  }, [currentUser]);

  async function login(email, password) {
    if (!auth) throw new Error("Auth not initialized");
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      // only reqest or store token if it is enabled or supported by the environment
      // if (await isFCMSupported()) {
      //   const fcmToken = await requestFCMToken();
      //   await upsertFCMToken({ fcmToken });
      // }

      return userCredential?.user;
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    if (!auth) throw new Error("Auth not initialized");
    setLoading(true);
    try {
      await auth.signOut();
    } catch (error) {
      console.error("Logout failed:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }

  async function getEmailVerficationEmail() {
    if (!auth?.currentUser) throw new Error("User not logged in");
    if (auth.currentUser.emailVerified) {
      throw new Error("Email already verified.");
    }

    setLoading(true);
    try {
      await sendEmailVerification(auth.currentUser, {
        url: `${window?.location?.href}`,
        handleCodeInApp: true,
      });
    } catch (error) {
      console.error("Email verification failed:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }

  async function getPasswordResetEmail(email) {
    if (!auth) throw new Error("Auth not initialized");

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email, {
        url: `${window?.location?.origin}/auth/login/`,
        handleCodeInApp: true,
      });
    } catch (error) {
      console.error("Password reset failed:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        login,
        logout,
        getPasswordResetEmail,
        getEmailVerficationEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
