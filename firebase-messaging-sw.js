// firebase-messaging-sw.js
importScripts(
  "https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js",
);
importScripts(
  "https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js",
);

const firebaseConfig = {
  apiKey: "AIzaSyB-4o-H_KHhpQI8kKpNzIPyDxeG2YTh8kk",
  authDomain: "github-lab-57ae7.firebaseapp.com",
  projectId: "github-lab-57ae7",
  storageBucket: "github-lab-57ae7.firebasestorage.app",
  messagingSenderId: "537485589099",
  appId: "1:537485589099:web:b04bc9604517e092ea4f2e",
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Обработка уведомлений, когда сайт закрыт (в фоне)
messaging.onBackgroundMessage((payload) => {
  console.log("[SW] Фоновое уведомление:", payload);
  const notificationTitle = payload.notification?.title || "Новое уведомление";
  const notificationOptions = {
    body: payload.notification?.body || "Текст уведомления",
    icon: "https://matrixxhagg.github.io/favicon.ico", // можно позже заменить на свою иконку
  };
  self.registration.showNotification(notificationTitle, notificationOptions);
});
