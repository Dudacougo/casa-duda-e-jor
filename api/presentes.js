const { tudo } = require("./_lib");

// Pública: só a lista de presentes que ainda falta ganhar, sem dados de dinheiro.
module.exports = async (req, res) => {
  try {
    const { itens } = await tudo();
    const lista = itens
      .filter((i) => i.status === "presente" && !i.ganhamos)
      .map(({ id, nome, link, loja, preco, qtd, comodo, obs, imagem }) => ({ id, nome, link, loja, preco, qtd, comodo, obs, imagem, status: "presente" }));
    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
    return res.status(200).json({ itens: lista });
  } catch (e) {
    return res.status(500).json({ erro: String(e.message || e) });
  }
};
