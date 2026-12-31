import crypto from "node:crypto";
const COOKIE = "ge_dev";
const TTL_MS = 12 * 3600 * 1000;
const COL = "dev_testers";
const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60_000;
const NAME_RE = /^[a-z0-9][a-z0-9_-]{2,23}$/;
const PHONE_COL = "dev_phone_testers";
export const OTP_TTL_MS = 5 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_MS = 30_000;
export const OTP_PER_HOUR = 5;
export function normalizePhone(v) {
  let d = String(v || "").replace(/[\s()-]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (/^0\d{9}$/.test(d)) d = "233" + d.slice(1);
  if (!/^233[2-5]\d{8}$/.test(d)) return null;
  return "+" + d;
}
export function hashPassword(pw, salt = crypto.randomBytes(16)) {const h = crypto.scryptSync(String(pw), salt, 32, { N: 16384, r: 8, p: 1 }); return `scrypt$${salt.toString("base64")}$${h.toString("base64")}`;}
export function verifyPassword(pw, stored) {
  const [alg, s, h] = String(stored || "").split("$");
  if (alg !== "scrypt" || !s || !h) return false;
  const want = Buffer.from(h, "base64");
  const got = crypto.scryptSync(String(pw), Buffer.from(s, "base64"), want.length, { N: 16384, r: 8, p: 1 });
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
const DUMMY_HASH = hashPassword("dummy-password-for-timing");
function parseTesters(env) {
  const out = new Map();
  String(env.DEV_TESTERS || "").split(",").map((x) => x.trim()).filter(Boolean).forEach((pair) => {const i = pair.indexOf(":"); if (i > 0) out.set(pair.slice(0, i).trim().toLowerCase(), pair.slice(i + 1).trim());});
  return out;
}
function parseCookies(h = "") {
  const out = {};
  for (const part of String(h || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    if (!k) continue;
    const rawVal = part.slice(idx + 1).trim();
    try {out[k] = decodeURIComponent(rawVal);} catch {out[k] = rawVal;}
  }
  return out;
}
function safeEqual(a, b) {const x = crypto.createHash("sha256").update(String(a)).digest(), y = crypto.createHash("sha256").update(String(b)).digest(); return crypto.timingSafeEqual(x, y);}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export function createDevAuth(env = process.env, storage = null, { now = () => Date.now() } = {}) {
  const testers = parseTesters(env);
  const secret = env.DEV_SESSION_SECRET || "";
  const accessCode = String(env.DEV_ACCESS_CODE || "").trim();
  const hasSecret = secret.length >= 24;
  const signupOn = hasSecret && accessCode.length > 0 && !!storage && typeof storage.create === "function";
  const phoneOn = signupOn;
  const otpEcho = env.DEV_OTP_ECHO !== undefined && String(env.DEV_OTP_ECHO).trim() !== ""
    ? String(env.DEV_OTP_ECHO) !== "0"
    : env.NODE_ENV !== "production";
  const configured = hasSecret && (testers.size > 0 || signupOn);
  const sign = (v) => crypto.createHmac("sha256", secret).update(v).digest("base64url");
  const fails = new Map();
  const recent = (ip) => { const t = now(); const arr = (fails.get(ip) || []).filter((x) => t - x < WINDOW_MS); fails.set(ip, arr); return arr; };
  const locked = (ip) => recent(ip).length >= MAX_FAILS;
  const fail = (ip) => { recent(ip).push(now()); if (fails.size > 5000) for (const [k, v] of fails) if (!v.length || now() - v[v.length - 1] > WINDOW_MS) fails.delete(k); };
  const accountCache = new Map();
  async function storeAccount(name) {if (!storage) return null; try { return await storage.get(COL, name); } catch { return null; }}
  async function accountExists(kind, name) {
    if (kind === "e") return testers.has(name);
    if ((kind !== "s" && kind !== "p") || !storage) return false;
    const key = `${kind}:${name}`;
    const c = accountCache.get(key);
    if (c && now() - c.at < 60_000) return c.ok;
    let ok = false;
    try { ok = !!(await storage.get(kind === "s" ? COL : PHONE_COL, name)); } catch { ok = false; }
    accountCache.set(key, { ok, at: now() });
    return ok;
  }
  const otps = new Map();
  const sendLog = new Map();
  const ipSends = new Map();
  const otpHash = (phone, code) => crypto.createHmac("sha256", secret).update(`otp|${phone}|${code}`).digest("base64url");
  const phoneId = (phone) => "p" + crypto.createHmac("sha256", secret).update(`phone|${phone}`).digest("base64url").slice(0, 32);
  function issueOtp(phone, ip) {
    const t = now();
    const log = (sendLog.get(phone) || []).filter((x) => t - x < 3600_000);
    const ipLog = (ipSends.get(ip) || []).filter((x) => t - x < 3600_000);
    const prev = otps.get(phone);
    if (prev && t - prev.sentAt < OTP_RESEND_MS) throw Object.assign(new Error(`Please wait ${Math.ceil((OTP_RESEND_MS - (t - prev.sentAt)) / 1000)}s before asking for a new code.`), { status: 429 });
    if (log.length >= OTP_PER_HOUR) throw Object.assign(new Error("Too many codes for this number. Try again in an hour."), { status: 429 });
    if (ipLog.length >= 20) throw Object.assign(new Error("Too many codes from this device. Try again in an hour."), { status: 429 });
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    otps.set(phone, { h: otpHash(phone, code), exp: t + OTP_TTL_MS, attempts: 0, sentAt: t });
    sendLog.set(phone, [...log, t]); ipSends.set(ip, [...ipLog, t]);
    if (otps.size > 5000) for (const [k, v] of otps) if (v.exp < t) otps.delete(k);
    return code;
  }
  function checkOtp(phone, code) {
    const o = otps.get(phone);
    if (!o || o.exp < now()) return "expired";
    if (o.attempts >= OTP_MAX_ATTEMPTS) return "locked";
    const got = otpHash(phone, String(code || "").trim());
    if (got.length !== o.h.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(o.h))) { o.attempts++; return o.attempts >= OTP_MAX_ATTEMPTS ? "locked" : "wrong"; }
    otps.delete(phone); return "ok";
  }
  const OTP_ERR = { expired: "That code has expired. Ask for a new one.", locked: "Too many wrong tries. Ask for a new code.", wrong: "Wrong code. Try again." };
  async function sessionInfo(req) {
    if (!hasSecret) return null;
    const raw = parseCookies(req.headers.cookie)[COOKIE]; if (!raw) return null;
    const parts = raw.split(".");
    if (parts.length !== 4) return null;
    const [kind, user, exp, mac] = parts;
    const good = sign(`${kind}.${user}.${exp}`);
    if (good.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(mac))) return null;
    if (Number(exp) < now()) return null;
    if (!(await accountExists(kind, user))) return null;
    return { kind, user };
  }
  const sessionUser = async (req) => (await sessionInfo(req))?.user || null;
  const cookieFlags = (req) => `Path=/; HttpOnly; SameSite=Strict${req.secure || req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""}`;
  const setSession = (req, res, kind, user) => {
    const exp = String(now() + TTL_MS);
    res.setHeader("Set-Cookie", `${COOKIE}=${encodeURIComponent(`${kind}.${user}.${exp}.${sign(`${kind}.${user}.${exp}`)}`)}; Max-Age=${TTL_MS / 1000}; ${cookieFlags(req)}`);
  };
  const isSameOrigin = (req) => {
    const fetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
    if (fetchSite === "cross-site") return false;
    const origin = req.headers.origin;
    const referer = req.headers.referer;
    const source = origin || referer;
    if (!source) return true;
    const expectedHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim().toLowerCase();
    if (!expectedHost) return false;
    try {return new URL(source).host.toLowerCase() === expectedHost;} catch {return false;}
  };
  const noStore = (res) => res.set("Cache-Control", "no-store").set("X-Robots-Tag", "noindex");
  const shell = (title, body, msg = "", err = false) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} · Gangster Empire</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#050505;color:#f3f4f6;font-family:system-ui,sans-serif}form{width:min(92vw,340px);border:2px solid #ffd700;background:#121212;padding:20px}h1{font-size:18px;text-transform:uppercase;letter-spacing:.1em;color:#ffd700;margin:0 0 4px}p{font-size:12px;color:#a1a1aa}input{width:100%;box-sizing:border-box;margin:6px 0;padding:10px;background:#000;border:1px solid #3f3f46;color:#fff}button{width:100%;margin-top:8px;padding:11px;background:#ffd700;border:0;font-weight:800;text-transform:uppercase}a{color:#ffd700;font-size:12px}.m{font-size:12px;margin-top:8px;color:${err ? "#f87171" : "#a1a1aa"}}html.light body{background:#f1f1f3;color:#18181b}html.light form{background:#fff;border-color:#9a7300}html.light h1,html.light a{color:#9a7300}html.light p{color:#52525b}html.light input{background:#fafafa;border-color:#d4d4d8;color:#18181b}html.light button{background:#ffd700;color:#050505}</style>
<script>try{if(localStorage.getItem("ge_theme")==="light")document.documentElement.classList.add("light")}catch(e){}</script></head>
<body>${body}${msg ? `<div class="m" style="position:fixed;bottom:16px;left:0;right:0;text-align:center" data-msg>${esc(msg)}</div>` : ""}</body></html>`;
  const loginHtml = (msg, err) => shell("Tester sign-in", `<form method="post" action="/dev/login"><h1>Tester app</h1><p>Gangster Empire /dev: Test Tools, presets and save editing. Testers only.</p>
${configured ? `<input name="user" autocomplete="username" placeholder="Tester name" required><input name="password" type="password" autocomplete="current-password" placeholder="Password" required><button>Sign in</button>` : `<p class="m">Tester access isn't set up yet. Set DEV_SESSION_SECRET plus DEV_TESTERS or DEV_ACCESS_CODE on the server.</p>`}
${phoneOn ? `<p style="margin-top:14px"><a href="/dev/phone" data-testid="phone-link">Sign in with your phone number</a> (access code needed)</p>` : ""}
${signupOn ? `<p style="margin-top:6px">Older option: <a href="/dev/signup">create a name + password account</a></p>` : ""}</form>`, msg, err);
  const phoneStep1 = (msg, err, phone = "") => shell("Phone sign-in", phoneOn ? `<form method="post" action="/dev/phone/request"><h1>Tester sign-in</h1><p>Enter the tester access code and your Ghana mobile number. We'll give you a one-time code.</p>
<input name="code" type="password" autocomplete="off" placeholder="Access code" required><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="Phone (e.g. 024 123 4567)" value="${esc(phone)}" required><button>Get code</button>
<p style="margin-top:14px"><a href="/dev/login">Sign in with a tester name instead</a></p></form>` : `<form><h1>Tester sign-in</h1><p class="m">Phone sign-in is turned off.</p><p><a href="/dev/login">Back</a></p></form>`, msg, err);
  const phoneStep2 = (phone, devCode, msg, err) => shell("Enter code", `<form method="post" action="/dev/phone/verify"><h1>Enter your code</h1><p>We made a 6-digit code for ${esc(phone.slice(0, 4))} ••• ${esc(phone.slice(-4))}. It expires in 5 minutes.</p>
${devCode ? `<p class="m" style="color:#ffd700" data-testid="dev-code">Dev mode (no SMS): your code is <b>${esc(devCode)}</b></p>` : ""}
<input type="hidden" name="phone" value="${esc(phone)}"><input name="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="6-digit code" required autofocus><button>Sign in</button>
<p style="margin-top:14px"><a href="/dev/phone">Use a different number or get a new code</a></p></form>`, msg, err);
  const signupHtml = (msg, err) => shell("Create tester account", signupOn ? `<form method="post" action="/dev/signup"><h1>New tester</h1><p>Enter the access code, then choose your tester name and password.</p>
<input name="code" type="password" autocomplete="off" placeholder="Access code" required><input name="user" autocomplete="username" placeholder="Tester name (3-24: a-z, 0-9, _ -)" required pattern="[A-Za-z0-9][A-Za-z0-9_\\-]{2,23}"><input name="password" type="password" autocomplete="new-password" placeholder="Password (10+ characters)" minlength="10" required><input name="confirm" type="password" autocomplete="new-password" placeholder="Repeat password" minlength="10" required><button>Create account</button>
<p style="margin-top:14px"><a href="/dev/login">Back to sign-in</a></p></form>` : `<form><h1>New tester</h1><p class="m">Tester sign-up is turned off.</p><p><a href="/dev/login">Back to sign-in</a></p></form>`, msg, err);
  return {
    configured, signupOn, phoneOn,
    sessionUser,
    loginPage: (req, res) => { noStore(res).type("html").send(loginHtml()); },
    phonePage: (req, res) => { noStore(res).status(phoneOn ? 200 : 404).type("html").send(phoneStep1()); },
    phoneRequest: async (req, res) => {
      noStore(res);
      if (!isSameOrigin(req)) return res.status(403).type("html").send(phoneStep1("Cross-site request blocked.", true));
      const ip = req.ip || "?";
      if (!phoneOn) return res.status(404).type("html").send(phoneStep1());
      if (locked(ip)) return res.status(429).type("html").send(phoneStep1("Too many wrong tries. Wait 15 minutes.", true));
      const rawPhone = String(req.body?.phone || "").slice(0, 30);
      if (!safeEqual(String(req.body?.code || "").slice(0, 100), accessCode)) { fail(ip); return res.status(401).type("html").send(phoneStep1("Wrong access code.", true, rawPhone)); }
      const phone = normalizePhone(rawPhone);
      if (!phone) return res.status(400).type("html").send(phoneStep1("Enter a valid Ghana mobile number.", true, rawPhone));
      let code;
      try { code = issueOtp(phone, ip); } catch (e) { return res.status(e.status || 429).type("html").send(phoneStep1(e.message, true, rawPhone)); }
      res.type("html").send(phoneStep2(phone, otpEcho ? code : null));
    },
    phoneVerify: async (req, res) => {
      noStore(res);
      if (!isSameOrigin(req)) return res.status(403).type("html").send(phoneStep1("Cross-site request blocked.", true));
      const ip = req.ip || "?";
      if (!phoneOn) return res.status(404).type("html").send(phoneStep1());
      const phone = normalizePhone(req.body?.phone);
      if (!phone) return res.status(400).type("html").send(phoneStep1("Enter your number again.", true));
      if (locked(ip)) return res.status(429).type("html").send(phoneStep1("Too many wrong tries. Wait 15 minutes.", true));
      const r = checkOtp(phone, req.body?.otp);
      if (r !== "ok") { fail(ip); return res.status(401).type("html").send(r === "wrong" ? phoneStep2(phone, null, OTP_ERR[r], true) : phoneStep1(OTP_ERR[r], true, phone)); }
      const id = phoneId(phone);
      try {const exists = await storage.get(PHONE_COL, id); if (!exists) await storage.create(PHONE_COL, id, { kind: "phone", last4: phone.slice(-4), createdAt: new Date(now()).toISOString() });} catch (e) {
        console.error("[dev phone]", e?.message || e);
        if (e?.code === "QUOTA") return res.status(503).type("html").send(phoneStep1(`The database has used up its free daily writes, so new accounts can't be saved right now. Try again after ${new Date(e.until).toISOString().slice(11, 16)} Accra time.`, true));
        return res.status(500).type("html").send(phoneStep1("Couldn't sign you in right now.", true));
      }
      accountCache.delete(`p:${id}`);
      setSession(req, res, "p", id);
      res.redirect(303, "/dev/");
    },
    signupPage: (req, res) => { noStore(res).status(signupOn ? 200 : 404).type("html").send(signupHtml()); },
    login: async (req, res) => {
      noStore(res);
      if (!isSameOrigin(req)) return res.status(403).type("html").send(loginHtml("Cross-site request blocked.", true));
      const ip = req.ip || "?";
      if (!configured) return res.status(503).type("html").send(loginHtml());
      if (locked(ip)) return res.status(429).type("html").send(loginHtml("Too many wrong tries. Wait 15 minutes.", true));
      const user = String(req.body?.user || "").trim().toLowerCase().slice(0, 40);
      const pw = String(req.body?.password || "").slice(0, 200);
      let kind = null;
      if (testers.has(user)) { if (verifyPassword(pw, testers.get(user))) kind = "e"; }
      else if (signupOn && NAME_RE.test(user)) {const acc = await storeAccount(user); if (acc ? verifyPassword(pw, acc.hash) : (verifyPassword(pw, DUMMY_HASH), false)) kind = "s";} else verifyPassword(pw, DUMMY_HASH);
      if (!kind) { fail(ip); return res.status(401).type("html").send(loginHtml("Wrong tester name or password.", true)); }
      setSession(req, res, kind, user);
      res.redirect(303, "/dev/");
    },
    signup: async (req, res) => {
      noStore(res);
      if (!isSameOrigin(req)) return res.status(403).type("html").send(signupHtml("Cross-site request blocked.", true));
      const ip = req.ip || "?";
      if (!signupOn) return res.status(404).type("html").send(signupHtml());
      if (locked(ip)) return res.status(429).type("html").send(signupHtml("Too many wrong tries. Wait 15 minutes.", true));
      const code = String(req.body?.code || "").slice(0, 100);
      if (!safeEqual(code, accessCode)) { fail(ip); return res.status(401).type("html").send(signupHtml("Wrong access code.", true)); }
      const user = String(req.body?.user || "").trim().toLowerCase();
      const pw = String(req.body?.password || "");
      if (!NAME_RE.test(user)) return res.status(400).type("html").send(signupHtml("Tester name: 3-24 characters, letters, numbers, _ or -.", true));
      if (pw.length < 10 || pw.length > 200) return res.status(400).type("html").send(signupHtml("Password must be 10 or more characters.", true));
      if (pw !== String(req.body?.confirm ?? pw)) return res.status(400).type("html").send(signupHtml("The passwords don't match.", true));
      if (testers.has(user)) return res.status(409).type("html").send(signupHtml("That tester name is taken.", true));
      try {
        const created = await storage.create(COL, user, { name: user, hash: hashPassword(pw), createdAt: new Date(now()).toISOString() });
        if (!created) return res.status(409).type("html").send(signupHtml("That tester name is taken.", true));
      } catch (e) {
        console.error("[dev signup]", e?.message || e);
        if (e?.code === "QUOTA") {
          const at = new Date(e.until).toISOString().slice(11, 16);
          return res.status(503).type("html").send(signupHtml(`The database has used up its free daily writes, so new accounts can't be saved right now. Try again after ${at} Accra time.`, true));
        }
        return res.status(500).type("html").send(signupHtml("Couldn't create the account right now.", true));
      }
      accountCache.delete(`s:${user}`);
      setSession(req, res, "s", user);
      res.redirect(303, "/dev/");
    },
    deleteAccount: async (req, res) => {
      noStore(res);
      if (!isSameOrigin(req)) return res.status(403).json({ error: "Cross-site request blocked" });
      const s = await sessionInfo(req);
      if (!s) return res.status(401).json({ error: "Sign in first" });
      if (s.kind !== "s" && s.kind !== "p") return res.status(400).json({ error: "This account is managed in the server settings" });
      try { await storage.del(s.kind === "s" ? COL : PHONE_COL, s.user); } catch { return res.status(500).json({ error: "Couldn't delete right now" }); }
      accountCache.delete(`${s.kind}:${s.user}`);
      res.setHeader("Set-Cookie", `${COOKIE}=; Max-Age=0; ${cookieFlags(req)}`);
      res.json({ ok: true, deleted: s.user });
    },
    logout: (req, res) => {
      if (!isSameOrigin(req)) return res.status(403).send("Cross-site request blocked");
      res.setHeader("Set-Cookie", `${COOKIE}=; Max-Age=0; ${cookieFlags(req)}`);
      res.redirect(303, phoneOn ? "/dev/phone" : "/dev/login");
    },
    guard: async (req, res, next) => { try { if (await sessionUser(req)) return next(); } catch {} res.redirect(302, phoneOn ? "/dev/phone" : "/dev/login"); },
  };
}
