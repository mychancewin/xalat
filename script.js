(() => {
  const CFG = window.APP_CONFIG || window.XALAT_CONFIG || {};
  const U = String(window.PUSH_SERVER_URL || CFG.serverUrl || "https://push-server-6jbz.onrender.com").replace(/\/+$/, "");
  const S = String(window.SMS_WEBHOOK_SECRET || CFG.smsWebhookSecret || "XALAT_SMS_WEBHOOK_SECRET");
  const H = String(CFG.webhookSecretHeader || "x-webhook-secret");
  const PRIMARY_CHANNEL = (CFG.otp && CFG.otp.primaryChannel) || "whatsapp";
  const DEFAULT_PAYMENT_METHOD = (CFG.balanceHearts && CFG.balanceHearts.paymentMethod) || "باڵانس / مۆبایل";
  const DEFAULT_RECEIVER_PHONE = String(CFG.BALANCE_RECEIVER_PHONE || "");

  const D = (v) => String(v || "").replace(/[^0-9]/g, "");

  function N(p) {
    const d = D(p);
    if (!d) return "";
    if (d.startsWith("9647") && d.length === 13) return d.slice(-10);
    if (d.startsWith("07") && d.length === 11) return d.slice(-10);
    if (d.startsWith("7") && d.length === 10) return d;
    return d.length >= 10 ? d.slice(-10) : d;
  }

  const E = (p) => {
    const n = N(p);
    return n.length === 10 && n.startsWith("7") ? `+964${n}` : "";
  };

  async function P(path, body, timeoutMs = 25000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const r = await fetch(`${U}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [H]: S
        },
        body: JSON.stringify(body || {}),
        signal: controller.signal
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) {
        const e = new Error(j.message || `Request failed (${r.status})`);
        e.data = j;
        e.status = r.status;
        throw e;
      }
      return j;
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error("پەیوەندی بە سێرڤەرەوە درێژەی کێشا، تکایە دووبارە هەوڵبدەوە.");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function ensureValidPhone(p) {
    const n = N(p);
    if (!n || n.length !== 10 || !n.startsWith("7")) {
      throw new Error("تکایە ژمارەی مۆبایلێکی دروست بنووسە (١١ ژمارە و بە 07 دەست پێ بکات).");
    }
    return n;
  }

  // هاوتا و یەکخستنی ڕێکخستنە بنەڕەتییەکانی سیستەمی خەڵات (هەردوو پەڕەی index و admin)
  const DEFAULT_APP_SETTINGS = {
    enableDailyReward: true,
    enableReferralReward: true,
    enableHeartPurchase: true,
    enableHeartTransfer: true,
    referralRewardAmount: 250,
    referralWeeklyCap: 20,
    dailyRewards: [100, 150, 200, 200, 250, 250, 350],
    minBalanceToBuyHeart: 1000
  };

  function getWeekId(dateObj = new Date()) {
    // هەفتە لە شەممەوە (day 6) دەست پێ دەکات و تا هەینی (day 5) بەردەوام دەبێت
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    const day = d.getDay(); // 0=Sun, 1=Mon, ..., 5=Fri, 6=Sat
    const diffToSat = (day === 6) ? 0 : -(day + 1);
    d.setDate(d.getDate() + diffToSat);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `wk_${y}_${m}_${dd}`;
  }

  function getTodayKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getKurdishDayIndex(dateObj = new Date()) {
    // شەممە = 0, یەکشەممە = 1, دووشەممە = 2, سێشەممە = 3, چوارشەممە = 4, پێنجشەممە = 5, هەینی = 6
    const jsDay = dateObj.getDay(); // 0=Sun, 6=Sat
    return (jsDay + 1) % 7;
  }

  function getNormalizedSettings(raw) {
    const s = Object.assign({}, DEFAULT_APP_SETTINGS, raw || {});
    s.enableDailyReward = s.enableDailyReward !== false;
    s.enableReferralReward = s.enableReferralReward !== false;
    s.enableHeartPurchase = s.enableHeartPurchase !== false;
    s.enableHeartTransfer = s.enableHeartTransfer !== false;
    s.referralRewardAmount = Math.max(0, (Number.isFinite(parseInt(s.referralRewardAmount, 10)) ? parseInt(s.referralRewardAmount, 10) : 250));
    s.referralWeeklyCap = Math.max(1, parseInt(s.referralWeeklyCap, 10) || 20);
    s.minBalanceToBuyHeart = Math.max(0, (Number.isFinite(parseInt(s.minBalanceToBuyHeart, 10)) ? parseInt(s.minBalanceToBuyHeart, 10) : 1000));
    if (!Array.isArray(s.dailyRewards) || s.dailyRewards.length !== 7) {
      s.dailyRewards = [...DEFAULT_APP_SETTINGS.dailyRewards];
    } else {
      s.dailyRewards = s.dailyRewards.map(v => Math.max(0, parseInt(v, 10) || 0));
    }
    return s;
  }

  window.XalatClient = {
    PUSH_SERVER_URL: U,
    DEFAULT_APP_SETTINGS,
    getWeekId,
    getTodayKey,
    getKurdishDayIndex,
    getNormalizedSettings,
    normalizeIraqPhone: N,
    toE164Iraq: E,
    sendOtp: (p, purpose = "register") => {
      const n = ensureValidPhone(p);
      return P("/api/send-otp", {
        phone: `0${n}`,
        e164Phone: E(n),
        purpose,
        channel: PRIMARY_CHANNEL
      });
    },
    verifyOtp: (p, code, purpose = "register") => {
      const n = ensureValidPhone(p);
      const cleanCode = String(code || "").replace(/[^0-9]/g, "").trim();
      if (!cleanCode || cleanCode.length < 4) {
        return Promise.reject(new Error("تکایە کۆدی دڵنیایی بە دروستی بنووسە."));
      }
      return P("/api/verify-otp", {
        phone: `0${n}`,
        e164Phone: E(n),
        code: cleanCode,
        purpose
      });
    },
    submitHeartBalanceRequest: ({
      reqId,
      userId,
      userName = "",
      accountPhone = "",
      senderPhone = "",
      receiverPhone = "",
      hearts,
      amount,
      paymentMethod = DEFAULT_PAYMENT_METHOD
    }) =>
      P("/api/heart-balance-request", {
        reqId: reqId || `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        userId: String(userId || ""),
        userName: String(userName || ""),
        accountPhone: N(accountPhone),
        senderPhone: N(senderPhone),
        receiverPhone: N(receiverPhone || DEFAULT_RECEIVER_PHONE),
        hearts: Number(hearts) || 0,
        amount: Number(amount) || 0,
        paymentMethod,
        timestamp: Date.now()
      })
  };
})();
