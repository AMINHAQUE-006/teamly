/* global self */
importScripts(
  "https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js"
);
importScripts(
  "https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyB90nZdhAjZz5z4oD_Dp4SZhM41xCP5shE",
  authDomain: "attendqr-imran.firebaseapp.com",
  projectId: "attendqr-imran",
  messagingSenderId: "447566095713",
  appId: "1:447566095713:web:46e337b517134cbddf1120",
});

const messaging = firebase.messaging();

// Background message listener (just logs, no UI needed here)
messaging.onBackgroundMessage(function (payload) {
  console.log(
    "[firebase-messaging-sw.js] Received background message",
    payload
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();

  const clickAction = event.notification.data?.click_action || "/";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(function (clientList) {
        const targetUrl = new URL(clickAction, self.location.origin);

        // Check if *exact full path* is already open
        for (const client of clientList) {
          const clientUrl = new URL(client.url);

          // ⚠️ If same path+query already open → focus it
          if (
            clientUrl.pathname + clientUrl.search ===
              targetUrl.pathname + targetUrl.search &&
            "focus" in client
          ) {
            return client.focus();
          }
        }

        // 🔁 If no exact match, open new tab
        if (clients.openWindow) {
          return clients.openWindow(targetUrl.href);
        }
      })
  );
});
