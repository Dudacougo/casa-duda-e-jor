const { autorizado, body } = require("./_lib");

const dec = (s) => String(s || "")
  .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/\s+/g, " ").trim();

function meta(html, names) {
  for (const n of names) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${n}["'][^>]*content=["']([^"']+)["']`, "i");
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${n}["']`, "i");
    const m = html.match(re1) || html.match(re2);
    if (m) return dec(m[1]);
  }
  return "";
}

function jsonLd(html) {
  const out = {};
  const blocks = html.match(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const b of blocks) {
    try {
      const j = JSON.parse(b.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, ""));
      const arr = [].concat(j["@graph"] || j);
      for (const x of arr) {
        if (!x || !/product/i.test([].concat(x["@type"]).join(" "))) continue;
        out.nome = out.nome || x.name;
        const img = [].concat(x.image || [])[0];
        out.imagem = out.imagem || (typeof img === "string" ? img : img && img.url);
        const of = [].concat(x.offers || [])[0];
        const p = of && (of.price || of.lowPrice || (of.priceSpecification && of.priceSpecification.price));
        if (p && !out.preco) out.preco = parseFloat(String(p).replace(",", "."));
      }
    } catch {}
  }
  return out;
}

const precoTexto = (s) => {
  const m = String(s).match(/R\$\s*([\d.]+,\d{2})/);
  return m ? parseFloat(m[1].replace(/\./g, "").replace(",", ".")) : 0;
};

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!autorizado(req)) return res.status(401).json({ erro: "senha" });
  try {
    const { url } = await body(req);
    let u;
    try { u = new URL(url); } catch { return res.status(400).json({ erro: "link" }); }
    if (u.protocol !== "https:" || /^(localhost|\d+\.\d+\.\d+\.\d+|\[.*\])$/i.test(u.hostname) || !u.hostname.includes("."))
      return res.status(400).json({ erro: "link" });
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(u.href, {
      signal: ctl.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        "Accept-Language": "pt-BR,pt;q=0.9",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    clearTimeout(t);
    const html = (await r.text()).slice(0, 1500000);
    const ld = jsonLd(html);
    const nome = ld.nome || meta(html, ["og:title", "twitter:title"]) || dec((html.match(/<title[^>]*>([^<]+)/i) || [])[1]);
    const preco = ld.preco || parseFloat(meta(html, ["product:price:amount", "og:price:amount", "price"]).replace(",", ".")) || precoTexto(html.slice(0, 400000)) || 0;
    let imagem = ld.imagem || meta(html, ["og:image", "og:image:secure_url", "twitter:image"]);
    if (imagem && imagem.startsWith("//")) imagem = "https:" + imagem;
    if (imagem && !/^https:\/\//i.test(imagem)) imagem = "";
    const loja = meta(html, ["og:site_name"]);
    return res.status(200).json({
      nome: String(nome || "").replace(/\s*[|\-–]\s*(Amazon|Magazine Luiza|Mercado Livre|Shopee|Casas Bahia|Americanas|Mobly|Tok&Stok|Leroy Merlin|Camicado|Westwing|MadeiraMadeira)[^|]*$/i, "").slice(0, 120),
      preco: preco > 0 && preco < 1e6 ? Math.round(preco * 100) / 100 : 0,
      imagem: imagem.slice(0, 600),
      loja: loja.slice(0, 40),
    });
  } catch (e) {
    return res.status(200).json({ nome: "", preco: 0, imagem: "", loja: "", aviso: "não deu pra ler a página" });
  }
};
