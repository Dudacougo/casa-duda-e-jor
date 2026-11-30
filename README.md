# Casa da Duda e da Jor

Dash da casa nova: lista por cômodo, extras e bobeirinhas, presentes, gastos, mudança + apê e o porquinho com medalhas.

## Como funciona

- `public/index.html`: o site inteiro.
- `api/data.js`: lê e salva os dados (precisa da senha da casa).
- `api/presentes.js`: lista de presentes pública, para os convidados (`/#convidados`).
- `api/link.js`: abre o link do produto e busca nome, preço e foto.
- Os dados ficam num Upstash Redis gratuito, ligado pela Vercel.

## Configuração na Vercel (uma vez só)

1. Em vercel.com, **Add New → Project** e importe este repositório. Não precisa mudar nada, é só **Deploy**.
2. No projeto, aba **Storage → Create Database → Upstash (Redis)**, plano grátis, e conecte ao projeto.
   Isso cria sozinho as variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN`.
3. (Opcional) Não há senha: quem tiver o link abre o dash, então não compartilhem o endereço.
4. Em **Deployments**, clique nos três pontinhos do último deploy e em **Redeploy**.

Pronto: o site abre no link `*.vercel.app` do projeto. Para os convidados, mandem o mesmo link com `/#convidados` no final.
