const { redis } = require("./_lib");

// Diagnóstico: mostra se a senha e o banco estão configurados (sem revelar valores).
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const vars = Object.keys(process.env).filter((k) => /REDIS|KV_|UPSTASH|STORAGE/.test(k)).sort();
  const out = { senha_configurada: !!process.env.SENHA_CASA, variaveis_do_banco: vars, banco: "?" };
  try { const [pong] = await redis([["PING"]]); out.banco = pong === "PONG" ? "ok" : String(pong); }
  catch (e) { out.banco = "erro: " + String(e.message || e); }
  return res.status(200).json(out);
};
