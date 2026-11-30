const crypto = require("crypto");
const { redis, autorizado, tudo, body, COLS } = require("./_lib");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!autorizado(req)) return res.status(401).json({ erro: "senha" });
  try {
    if (req.method === "GET") return res.status(200).json(await tudo());
    if (req.method !== "POST") return res.status(405).end();
    const b = await body(req);
    const { op, c, id, data } = b || {};
    if (op === "config") {
      if (!data || typeof data !== "object") return res.status(400).json({ erro: "dados" });
      await redis([["SET", "casa:config", JSON.stringify(data)]]);
      return res.status(200).json({ ok: true });
    }
    if (!COLS.includes(c)) return res.status(400).json({ erro: "colecao" });
    const key = "casa:" + c;
    if (op === "add") {
      if (!data || typeof data !== "object") return res.status(400).json({ erro: "dados" });
      const nid = crypto.randomUUID();
      const { id: _x, ...rest } = data;
      await redis([["HSET", key, nid, JSON.stringify(rest)]]);
      return res.status(200).json({ id: nid });
    }
    if (typeof id !== "string" || !id || id.length > 80) return res.status(400).json({ erro: "id" });
    if (op === "update") {
      const [atual] = await redis([["HGET", key, id]]);
      if (!atual) return res.status(404).json({ erro: "nao existe" });
      const { id: _x, ...rest } = data || {};
      const novo = { ...JSON.parse(atual), ...rest };
      await redis([["HSET", key, id, JSON.stringify(novo)]]);
      return res.status(200).json({ ok: true });
    }
    if (op === "delete") {
      await redis([["HDEL", key, id]]);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ erro: "op" });
  } catch (e) {
    return res.status(500).json({ erro: String(e.message || e) });
  }
};
