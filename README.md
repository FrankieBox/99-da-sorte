# 99 da sorte

Sistema de concursos diários (08:10 às 21:10), reserva de bilhetes por dezena (01–00), checkout Pix provisório, área de membros e painel ADM.

## Estrutura
- `server.js` — Servidor Express e API REST (página principal `/` aponta para `concursos-99.html`)
- `public/concursos-99.html` / `.css` / `.js` — Landing page principal dos concursos diários
- `public/membros.html` — Área de membros e consulta de bilhetes por WhatsApp/ID
- `public/adm.html` — Central ADM & Financeiro
- `public/terminal.html` / `app.js` / `style.css` — Terminal presencial de cotações e lançamentos
- `data/agentes.json` — Configuração base dos agentes de aquecimento
