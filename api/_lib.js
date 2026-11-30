const crypto = require("crypto");

// Aceita qualquer prefixo que a Vercel der (KV_, STORAGE_, UPSTASH_REDIS_...).
const envFim = (fim) => {
  const k = Object.keys(process.env).find((n) => n.endsWith(fim) && !n.includes("READ_ONLY") && process.env[n]);
  return k ? process.env[k] : "";
};
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || envFim("REST_API_URL") || envFim("REDIS_REST_URL");
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || envFim("REST_API_TOKEN") || envFim("REDIS_REST_TOKEN");
const COLS = ["itens", "gastos", "mudanca", "caixinha"];

async function redis(cmds) {
  if (!URL_ || !TOKEN) throw new Error("Banco de dados não configurado (falta ligar o Upstash Redis na Vercel).");
  const r = await fetch(URL_.replace(/\/$/, "") + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error("Erro no banco: " + r.status);
  const out = await r.json();
  return out.map((x) => {
    if (x.error) throw new Error(x.error);
    return x.result;
  });
}

function autorizado(req) {
  const senha = String(process.env.SENHA_CASA || "");
  const dada = String(req.headers["x-senha"] || "");
  if (!senha) return false;
  const a = crypto.createHash("sha256").update(senha).digest();
  const b = crypto.createHash("sha256").update(dada).digest();
  return crypto.timingSafeEqual(a, b);
}

const parse = (h) => Object.entries(h || {}).map(([id, v]) => {
  if (Array.isArray(h)) return null;
  try { return { ...JSON.parse(v), id }; } catch { return null; }
}).filter(Boolean);

// Upstash HGETALL returns a flat array [k1, v1, k2, v2, ...]
const hash = (arr) => {
  if (!Array.isArray(arr)) return arr || {};
  const o = {};
  for (let i = 0; i < arr.length; i += 2) o[arr[i]] = arr[i + 1];
  return o;
};

async function tudo() {
  const res = await redis([...COLS.map((c) => ["HGETALL", "casa:" + c]), ["GET", "casa:config"]]);
  const out = {};
  COLS.forEach((c, i) => (out[c] = parse(hash(res[i]))));
  try { out.config = JSON.parse(res[COLS.length] || "{}"); } catch { out.config = {}; }
  return out;
}

async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let s = "";
  for await (const ch of req) { s += ch; if (s.length > 300000) throw new Error("grande demais"); }
  return s ? JSON.parse(s) : {};
}

module.exports = { redis, autorizado, tudo, body, COLS };
