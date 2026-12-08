# jordandata.com.br

Portfólio de **Análise de Dados e Ciência de Dados** de Jordan Zitzke Pinho, Mestre em Engenharia de Computação (FURG).

**Site:** https://jordandata.com.br

O site tem um objetivo: mostrar, em menos de 30 segundos, como cada projeto parte de uma pergunta de negócio e chega a uma recomendação. Cada case segue o roteiro **PACE** (Plan, Analyze, Construct, Execute), e o título de cada gráfico é a conclusão dele.

---

## Stack

| Parte | Ferramenta |
|---|---|
| Site | HTML, CSS e JavaScript puros, empacotados com [Vite](https://vite.dev) |
| Conteúdo | `data/profile.json` e `data/projects.local.json`, convertidos em HTML no build (o site funciona sem JavaScript) |
| Gráficos | [Observable Plot](https://observablehq.com/plot/) no build (com jsdom): o SVG sai pronto no HTML, sem JS extra no navegador |
| Animações | [GSAP](https://gsap.com) + ScrollTrigger em `src/js/motion.js`: revelam o conteúdo ao rolar, uma vez só; desligadas com `prefers-reduced-motion` e sem JS o conteúdo aparece normalmente |
| Qualidade | ESLint, Stylelint, Prettier e html-validate; checagem no pre-commit (husky + lint-staged); Lighthouse CI em todo PR (acessibilidade 100, SEO 100, boas práticas ≥ 95, desempenho ≥ 95) |
| Idiomas | Português em `/` e inglês em `/en/` (seletor PT/EN na nav, `hreflang`). Textos de interface em `src/js/render/i18n.js`; conteúdo em blocos `"en"` dos JSONs e `case.en.md` |
| SEO | Meta tags e Open Graph por página, imagem de compartilhamento (`public/og-image.png`, fonte em `scripts/og/`), dados estruturados `Person`, `sitemap.xml` e `robots.txt` gerados no build |
| Analytics | [GoatCounter](https://www.goatcounter.com) (sem cookies), ligado só quando `analytics.goatcounter` do `profile.json` tem o código do site |
| CI/CD | GitHub Actions: CI em todo PR; deploy no GitHub Pages a cada push na `main`, uma vez por dia e manual, trazendo antes os projetos dos repositórios com o tópico `portfolio` |
| Hospedagem | GitHub Pages com domínio próprio (DNS no Registro.br) |
| Fontes | Inter e JetBrains Mono, auto-hospedadas (licença SIL OFL), reduzidas ao alfabeto latino (português, pontuação, setas): 144 KB no total. Para refazer a partir das originais: `pip install fonttools brotli` e `pyftsubset <original>.woff2 --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+20BD,U+2122,U+2190-2195,U+2212,U+2215,U+2248,U+2260,U+2264-2265" --layout-features+=tnum,case --flavor=woff2 --output-file=public/fonts/<nome>.woff2` |

---

## Rodar localmente

Requisitos: **Node 22** e **npm**.

```bash
git clone git@github.com:JordanZitzke/jordandata-portfolio.git
cd jordandata-portfolio
npm install        # instala as dependências e ativa o pre-commit
npm run dev        # abre em http://localhost:5173
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor local com recarga automática |
| `npm run build` | Gera o site final em `dist/` |
| `npm run preview` | Serve a pasta `dist/` para conferir o build |
| `npm run lint` | ESLint + Stylelint + html-validate (home e páginas de case) |
| `npm run sync` | Baixa os projetos dos repositórios com o tópico `portfolio` para `data/generated/` |
| `npm run cases` | Gera as páginas de case em `projetos/` (o dev e o build já fazem isso sozinhos) |
| `npm run format` | Formata tudo com Prettier |
| `npm run format:check` | Só confere a formatação (é o que o CI roda) |

---

## Estrutura

```
├── .github/workflows/
│   ├── ci.yml            # lint + formatação + build em todo PR
│   └── deploy.yml        # build + publicação no GitHub Pages (push na main)
├── data/
│   ├── profile.json      # nome, links, habilidades, experiência, publicações, cursos
│   ├── projects.local.json # projetos sem repositório público (manual)
│   ├── generated/          # projetos baixados do GitHub (npm run sync; fora do git)
│   └── projects/<slug>/    # case.pt.md + charts/*.csv de cada projeto
├── docs/                 # tutoriais de manutenção
├── public/               # copiado como está: CNAME, fontes
├── scripts/
│   ├── sync-projects.mjs # busca repos com o tópico portfolio e baixa portfolio/
│   └── build-cases.mjs   # gera projetos/<slug>/ e en/projetos/<slug>/ (pastas ignoradas pelo git)
├── src/
│   ├── main.js           # importa os estilos, o filtro e as animações
│   ├── js/render/        # funções que transformam os JSONs em HTML (no build): perfil, cards, case, gráficos
│   ├── templates/        # case.html + partials/ (nav, contato, rodapé compartilhados)
│   └── styles/
│       ├── tokens.css    # cores, tipografia e espaçamentos (fonte da verdade)
│       ├── base.css      # reset, tipografia, container, seções
│       └── components/   # um arquivo por componente (nav, card, chart...)
├── en/index.html         # home em inglês (mesmos marcadores)
├── index.html            # home, com marcadores {{campo}}, <!-- render:bloco --> e <!-- include:parte -->
└── vite.config.js        # plugin que injeta os JSONs no HTML
```

### Como o conteúdo chega na página

As páginas têm três tipos de marcador, trocados pelo Vite na hora do build:

- `<!-- include:header -->` vira o arquivo `src/templates/partials/header.html` (nav, contato e rodapé são os mesmos em todas as páginas);
- `{{links.github}}` vira o valor do campo no `data/profile.json`;
- `<!-- render:experience -->` vira uma lista inteira em HTML, gerada em `src/js/render/profile.js`.

Campo vazio aparece no site como `[preencher]` e gera um aviso no terminal durante o build. Assim nenhuma lacuna passa despercebida.

---

## Fluxo de trabalho

1. Criar uma branch a partir da `main`: `feat/…`, `fix/…`, `docs/…` ou `chore/…`.
2. Commitar seguindo [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (`feat: adiciona card de projeto`). O pre-commit roda lint e Prettier nos arquivos alterados.
3. Abrir um PR. O CI (**Lint e build**) precisa passar; a `main` é protegida e só aceita merge por PR.
4. Depois do merge, o deploy publica o site sozinho em poucos minutos.

---

## Documentação

| Tutorial | Quando usar |
|---|---|
| [Como adicionar um projeto](docs/como-adicionar-projeto.md) | Novo projeto no portfólio |
| [Como preencher as lacunas](docs/como-preencher-lacunas.md) | Trocar os `[preencher]` por conteúdo real |
| [Como atualizar perfil e CV](docs/como-atualizar-perfil-e-cv.md) | Experiência, habilidades, cursos, publicações, CV em PDF |
| [Deploy e domínio](docs/deploy-e-dominio.md) | Como o site vai ao ar, DNS e o que fazer se algo falhar |

---

## Contato

- E-mail: jordan.zitzke.rs@gmail.com
- LinkedIn: https://www.linkedin.com/in/jordan-zitzke-13417927b/
- GitHub: https://github.com/JordanZitzke
