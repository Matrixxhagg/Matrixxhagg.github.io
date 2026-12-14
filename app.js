import {
  getMessaging,
  getToken,
  onMessage,
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  getAuth,
  GithubAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

// 🔑 Твой конфиг Firebase
const firebaseConfig = {
  apiKey: "AIzaSyB-4o-H_KHhpQI8kKpNzIPyDxeG2YTh8kk",
  authDomain: "github-lab-57ae7.firebaseapp.com",
  projectId: "github-lab-57ae7",
  storageBucket: "github-lab-57ae7.firebasestorage.app",
  messagingSenderId: "537485589099",
  appId: "1:537485589099:web:b04bc9604517e092ea4f2e",
  measurementId: "G-XDBZRC31RW",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const messaging = getMessaging(app);

// ===== РЕГИСТРАЦИЯ SERVICE WORKER ПРИ СТАРТЕ =====
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/firebase-messaging-sw.js", { updateViaCache: "none" })
    .then((reg) => console.log("SW зарегистрирован при старте:", reg))
    .catch((err) => console.error("Ошибка регистрации SW:", err));
}

// ===== DOM =====
const authScreen = document.getElementById("authScreen");
const userBox = document.getElementById("userBox");
const avatar = document.getElementById("avatar");
const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");
const userUid = document.getElementById("userUid");
const statusEl = document.getElementById("status");

const emailForm = document.getElementById("emailForm");
const emailInput = document.getElementById("email");
const passInput = document.getElementById("password");
const emailSubmit = document.getElementById("emailSubmit");
const switchMode = document.getElementById("switchMode");
const switchText = document.getElementById("switchText");

let isRegisterMode = false;

function setStatus(text, cls = "") {
  statusEl.textContent = text;
  statusEl.className = "status " + cls;
}

// ===== Сохранение в Firestore =====
async function saveUser(user, provider) {
  try {
    await setDoc(
      doc(db, "users", user.uid),
      {
        displayName: user.displayName || "",
        email: user.email || "",
        photoURL: user.photoURL || "",
        provider,
        createdAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (e) {
    console.warn("Не удалось сохранить в Firestore:", e);
  }
}

// ===== OAuth-входы =====
async function loginWithProvider(provider, providerName) {
  try {
    setStatus(`Открываем окно ${providerName}…`);
    const result = await signInWithPopup(auth, provider);
    await saveUser(result.user, providerName.toLowerCase());
    setStatus(`Успешный вход через ${providerName} ✅`, "ok");
  } catch (err) {
    console.error(err);
    if (err.code === "auth/operation-not-allowed") {
      setStatus(`Провайдер ${providerName} не включён в Firebase`, "err");
    } else if (err.code === "auth/popup-closed-by-user") {
      setStatus("Окно входа закрыто");
    } else {
      setStatus(`Ошибка: ${err.code || err.message}`, "err");
    }
  }
}

document.getElementById("loginGithub").addEventListener("click", () => {
  const p = new GithubAuthProvider();
  p.addScope("read:user");
  p.addScope("user:email");
  loginWithProvider(p, "GitHub");
});

document.getElementById("loginGoogle").addEventListener("click", () => {
  const p = new GoogleAuthProvider();
  loginWithProvider(p, "Google");
});

document.getElementById("loginApple").addEventListener("click", () => {
  setStatus(
    "Вход через Apple сейчас недоступен (требуется аккаунт разработчика)",
    "err",
  );
});

// ===== Email / Password =====
switchMode.addEventListener("click", (e) => {
  e.preventDefault();
  isRegisterMode = !isRegisterMode;
  emailSubmit.textContent = isRegisterMode ? "Зарегистрироваться" : "Войти";
  switchText.textContent = isRegisterMode
    ? "Уже есть аккаунт?"
    : "Нет аккаунта?";
  switchMode.textContent = isRegisterMode ? "Войти" : "Зарегистрироваться";
  setStatus("");
});

emailForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  const pass = passInput.value;

  try {
    setStatus(isRegisterMode ? "Создаём аккаунт…" : "Входим…");

    if (isRegisterMode) {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(cred.user, { displayName: email.split("@")[0] });
      await saveUser(cred.user, "email");
      setStatus("Аккаунт создан ✅", "ok");
    } else {
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      await saveUser(cred.user, "email");
      setStatus("Успешный вход ✅", "ok");
    }
    emailForm.reset();
  } catch (err) {
    console.error(err);
    const map = {
      "auth/invalid-email": "Некорректный email",
      "auth/user-not-found": "Пользователь не найден",
      "auth/wrong-password": "Неверный пароль",
      "auth/invalid-credential": "Неверный email или пароль",
      "auth/email-already-in-use": "Этот email уже зарегистрирован",
      "auth/weak-password": "Пароль слишком короткий (мин. 6 символов)",
    };
    setStatus(map[err.code] || `Ошибка: ${err.code || err.message}`, "err");
  }
});

// ===== Выход =====
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  setStatus("Вы вышли из аккаунта");
});

// ===== Следим за состоянием =====
onAuthStateChanged(auth, (user) => {
  if (user) {
    authScreen.classList.add("hidden");
    userBox.classList.remove("hidden");

    avatar.src =
      user.photoURL ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || user.email || "U")}&background=000&color=0f0`;
    userName.textContent = user.displayName || "Пользователь";
    userEmail.textContent = user.email || "(email скрыт)";
    userUid.textContent = `UID: ${user.uid}`;

    loadStudents();
  } else {
    authScreen.classList.remove("hidden");
    userBox.classList.add("hidden");
    setStatus("");
  }
});

// ==========================================
// 🟢 АНИМАЦИЯ МАТРИЦЫ (1 и 0)
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("matrix");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const alphabet = "01";
  const fontSize = 16;
  const columns = canvas.width / fontSize;
  const drops = [];
  for (let x = 0; x < columns; x++) drops[x] = 1;

  function draw() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#4AF626";
    ctx.font = fontSize + "px monospace";

    for (let i = 0; i < drops.length; i++) {
      const text = alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      ctx.fillText(text, i * fontSize, drops[i] * fontSize);
      if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
        drops[i] = 0;
      }
      drops[i]++;
    }
  }

  setInterval(draw, 50);
  window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
});

// ==========================================
// 🎓 ЛОГИКА ДЛЯ СТУДЕНТОВ
// ==========================================
const studentForm = document.getElementById("studentForm");
const studentsList = document.getElementById("studentsList");
const studentsCol = collection(db, "students");

if (studentForm) {
  studentForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("studentName").value.trim();
    const age = document.getElementById("studentAge").value.trim();
    if (!name || !age) return;

    try {
      await addDoc(studentsCol, {
        name,
        age: Number(age),
        createdAt: serverTimestamp(),
      });
      studentForm.reset();
      setStatus(`Студент ${name} добавлен ✅`, "ok");
    } catch (err) {
      console.error(err);
      setStatus(`Ошибка добавления: ${err.message}`, "err");
    }
  });
}

function loadStudents() {
  if (!studentsList) return;
  const q = query(studentsCol, orderBy("createdAt", "desc"));

  onSnapshot(
    q,
    (snapshot) => {
      studentsList.innerHTML = "";
      if (snapshot.empty) {
        studentsList.innerHTML = `<p class="muted small" style="text-align:center; margin-top:10px;">В списке пока никого нет</p>`;
        return;
      }
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const item = document.createElement("div");
        item.className = "student-item";
        item.innerHTML = `
          <span class="student-name">${data.name}</span>
          <span class="student-age">${data.age} лет</span>
        `;
        studentsList.appendChild(item);
      });
    },
    (error) => {
      console.error("Ошибка чтения из Firestore:", error);
      if (error.code === "permission-denied") {
        studentsList.innerHTML = `<p class="muted small" style="text-align:center; margin-top:10px;">Загрузка данных…</p>`;
      } else {
        studentsList.innerHTML = `<p class="status err" style="text-align:center;">Ошибка: ${error.message}</p>`;
      }
    },
  );
}

// ==========================================
// 🔔 ПУШ-УВЕДОМЛЕНИЯ (FCM)
// ==========================================
const VAPID_KEY =
  "BIHrfMMAqZ897gGSX2PCr8KbnEuU0F0mJSqMOKKej6ekyeMP0f4wuJF8yQ78qbUD01jkyTuXhbIG-EnFSTI5vXI";

async function enableNotifications() {
  try {
    // Ждём, пока Service Worker будет готов
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js",
        { updateViaCache: "none" },
      );
      await navigator.serviceWorker.ready;
      console.log("SW готов:", reg);
    } else {
      setStatus("Service Worker не поддерживается браузером", "err");
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setStatus("Вы отклонили уведомления", "err");
      return;
    }

    setStatus("Запрашиваем токен...");
    const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });

    if (currentToken) {
      console.log("FCM Token:", currentToken);
      setStatus("Уведомления подключены! Токен в консоли ✅", "ok");
    } else {
      setStatus("Не удалось получить токен. Проверьте разрешения.", "err");
    }

    onMessage(messaging, (payload) => {
      console.log("Пришло сообщение:", payload);
      alert(
        `Уведомление: ${payload.notification.title}\n${payload.notification.body}`,
      );
    });
  } catch (err) {
    console.error("Ошибка при настройке уведомлений:", err);
    setStatus(`Ошибка FCM: ${err.message}`, "err");
  }
}

document
  .getElementById("notifyBtn")
  ?.addEventListener("click", enableNotifications);
