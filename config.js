// Client & Firebase configuration for پرسیار و خەڵات / push-server
const firebaseConfig = {
  apiKey: "AIzaSyDGCRGaFfeB31tBcoVgGdsU6vJqQnAGIxI",
  authDomain: "prsyar-w-xalat.firebaseapp.com",
  databaseURL: "https://prsyar-w-xalat-default-rtdb.firebaseio.com",
  projectId: "prsyar-w-xalat",
  storageBucket: "prsyar-w-xalat.firebasestorage.app",
  messagingSenderId: "91715305022",
  appId: "1:91715305022:web:a3f9839acc119cb38b1b6f",
  measurementId: "G-F41VETD3CX"
};

(function () {
  const PUSH_SERVER_URL = "https://push-server-6jbz.onrender.com";
  const SMS_WEBHOOK_SECRET = "";

  const APP_CONFIG = {
    appName: "پرسیار و خەڵات",
    FIREBASE_CONFIG: firebaseConfig,
    serverUrl: PUSH_SERVER_URL,
    FCM_SERVER_URL: PUSH_SERVER_URL + "/send-notification",
    PUSH_API_URL: PUSH_SERVER_URL + "/api/send-push",
    FCM_VAPID_KEY: "BEHUENMHfssQMmFLH2w7fr0CdV-VIkt0RLmp1xy-xgCUMl96CupiyQ3B41LJM1vx_ycqwYM14F8_q9EqUumufEk", //
    webhookSecretHeader: "x-webhook-secret",
    smsWebhookSecret: SMS_WEBHOOK_SECRET,
    MAX_HEARTS: 10,
    PAGE_SIZE: 20,
    ENTRY_LOCK_SEC: 15,
    MIN_PASSWORD_LEN: 4,
    BALANCE_RECEIVER_PHONE: "",
    otp: {
      primaryChannel: "whatsapp",
      fallbackChannel: "sms",
      ttlSeconds: 300
    },
    balanceHearts: {
      matchWindowMinutes: 30,
      currency: "IQD",
      paymentMethod: "باڵانس / مۆبایل"
    },
    phone: {
      countryCode: "+964",
      nationalLength: 10
    }
  };

  const DEFAULT_LEVELS = {
    level1: {
      id: "level1",
      title: "ئاستی یەکەم",
      prize: "خەڵاتی ئاستی یەکەم",
      desc: "پێشبڕکێی خێرا و وەڵامی دروست",
      status: "closed",
      startTime: "",
      requiredLink: "",
      requiredLinkPlatform: "",
      requiredLinkAction: "follow",
      questions: []
    },
    level2: {
      id: "level2",
      title: "ئاستی دووەم",
      prize: "خەڵاتی ئاستی دووەم",
      desc: "پێشبڕکێی مامناوەند",
      status: "closed",
      startTime: "",
      requiredLink: "",
      requiredLinkPlatform: "",
      requiredLinkAction: "follow",
      questions: []
    },
    level3: {
      id: "level3",
      title: "ئاستی سێیەم (خەڵاتی ١٠ دڵ)",
      prize: "١ دڵ ❤️ بۆ هەر ٦ وەڵامی ڕاست",
      desc: "بانکی تا ٥٠ پرسیار و ١٠ دڵ بۆ هەر خولێک",
      status: "closed",
      startTime: "",
      requiredLink: "",
      requiredLinkPlatform: "",
      requiredLinkAction: "follow",
      sessionId: "l3_session_init",
      sessionRewards: {},
      questions: []
    }
  };

  let dbRef = null;
  if (typeof firebase !== "undefined" && typeof firebase.initializeApp === "function") {
    if (!firebase.apps || firebase.apps.length === 0) {
      firebase.initializeApp(firebaseConfig);
    }
    if (typeof firebase.database === "function") {
      dbRef = firebase.database();
      window.firebaseDB = dbRef;
    }
    if (typeof firebase.messaging === "function") {
      try {
        window.firebaseMessaging = firebase.messaging();
      } catch (e) {
        console.warn("FCM Messaging init warning:", e);
      }
    }
  }

  const DB = {
    async get(path) {
      if (!dbRef) return null;
      const snap = await dbRef.ref(path).get();
      return snap.exists() ? snap.val() : null;
    },
    async set(path, val) {
      if (!dbRef) return;
      return dbRef.ref(path).set(val);
    },
    async update(path, val) {
      if (!dbRef) return;
      return dbRef.ref(path).update(val);
    },
    async remove(path) {
      if (!dbRef) return;
      return dbRef.ref(path).remove();
    },
    async addLog(type, message, userId = "-", userName = "-") {
      if (!dbRef) return;
      const id = "log_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      return dbRef.ref(`logs/${id}`).set({
        id,
        type,
        message,
        userId,
        userName,
        timestamp: Date.now()
      });
    }
  };

  function calcAutoTime(text) {
    const len = String(text || "").trim().length;
    return Math.max(10, Math.min(45, Math.ceil(len / 8) + 6));
  }

  function getLevelTimeState(startTimeStr) {
    const startMs = new Date(startTimeStr).getTime();
    if (Number.isNaN(startMs)) return { phase: "started", remainingSec: 0 };
    const now = Date.now();
    const diffSec = Math.floor((startMs - now) / 1000);
    const lockSec = APP_CONFIG.ENTRY_LOCK_SEC || 15;

    if (diffSec > 180) return { phase: "waiting_far", remainingSec: diffSec };
    if (diffSec > 60) return { phase: "link_window", remainingSec: diffSec };
    if (diffSec > lockSec) return { phase: "lobby_open", remainingSec: diffSec };
    if (diffSec > 0) return { phase: "lobby_locked", remainingSec: diffSec };
    return { phase: "started", remainingSec: 0 };
  }

  function formatKurdishDate(ts) {
    if (!ts) return "-";
    try {
      return new Date(ts).toLocaleString("ku-IQ", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return new Date(ts).toISOString().slice(0, 16).replace("T", " ");
    }
  }

  window.firebaseConfig = firebaseConfig;
  window.PUSH_SERVER_URL = PUSH_SERVER_URL;
  window.SMS_WEBHOOK_SECRET = SMS_WEBHOOK_SECRET;
  window.APP_CONFIG = APP_CONFIG;
  window.XALAT_CONFIG = APP_CONFIG;
  window.DEFAULT_LEVELS = DEFAULT_LEVELS;
  window.DB = DB;
  window.calcAutoTime = calcAutoTime;
  window.getLevelTimeState = getLevelTimeState;
  window.formatKurdishDate = formatKurdishDate;
})();
