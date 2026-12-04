# Deploy e domínio

Como o site sai do código e chega em https://jordandata.com.br, e o que fazer quando algo dá errado.

## Visão geral

```
branch → PR → CI "Lint e build" verde → merge na main → Deploy → GitHub Pages → jordandata.com.br
```

Tudo roda no **GitHub Actions**. O repositório é público, então os minutos são gratuitos e não gastam a cota da conta.

## Os dois workflows

### CI: `.github/workflows/ci.yml`

- **Quando roda:** em todo PR para a `main`, em todo push na `main` (menos mudanças só em `.md`) e manualmente.
- **O que faz:** `npm ci` → `npm run lint` → `npm run format:check` → `npm run build`.
- **Por que importa:** o check **Lint e build** é obrigatório na proteção da `main`. Sem ele verde, o botão de merge fica bloqueado.

### Deploy: `.github/workflows/deploy.yml`

- **Quando roda:** em todo push na `main` (ou seja, a cada merge) e manualmente.
- **O que faz:** dois jobs.
  1. **Build:** pergunta ao Pages o caminho base do site, roda `npm run build` e empacota a pasta `dist/`.
  2. **Publicar:** envia o pacote para o GitHub Pages.
- **Caminho base:** o Vite lê a variável `BASE_PATH`. Com domínio próprio ela fica vazia (site na raiz `/`). No endereço provisório `jordanzitzke.github.io/jordandata-portfolio/` ela vale `/jordandata-portfolio/`. Isso é automático; não há o que configurar.

### Rodar à mão

Aba **Actions** → escolha **CI** ou **Deploy** na lateral → **Run workflow** → **Run workflow**.

Use para republicar o site sem mudar código, por exemplo depois de mexer na configuração do domínio.

## Checagem local (pre-commit)

Antes de cada `git commit`, o **husky** roda o **lint-staged**, que checa só os arquivos do commit:

| Arquivo | Checagem |
|---|---|
| `.js`, `.mjs` | ESLint (corrige o que der) + Prettier |
| `.css` | Stylelint (corrige o que der) + Prettier |
| `.html` | html-validate + Prettier |
| `.json`, `.yml` | Prettier |

Se sobrar erro, o commit é bloqueado e o motivo aparece no terminal. Corrija e commite de novo. O gancho é ativado pelo `npm install` (script `prepare`).

## Domínio

### Configuração atual

| Onde | O quê |
|---|---|
| `public/CNAME` | `jordandata.com.br` |
| Registro.br → DNS → **Configurar zona DNS** (modo avançado) | 4 registros **A** com nome vazio: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
| | 1 registro **CNAME**: `www` → `jordanzitzke.github.io` |
| GitHub → Settings → Pages | Source: **GitHub Actions** · Custom domain: `jordandata.com.br` · **Enforce HTTPS** marcado |

> O Registro.br não aceita `@` no nome. Para o domínio raiz, deixe o campo **Nome vazio**.

### Conferir o DNS

```bash
dig jordandata.com.br +short        # deve listar os 4 IPs 185.199.x.153
dig www.jordandata.com.br +short    # deve mostrar jordanzitzke.github.io e os IPs
```

Os IPs do GitHub Pages podem mudar com o tempo. Confira na [documentação oficial](https://docs.github.com/pt/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) antes de mexer no DNS.

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| PR sem o check "Lint e build" por vários minutos | Atraso do GitHub ao disparar Actions (aconteceu no primeiro uso) | Esperar uns minutos. Se não aparecer, rodar o CI à mão pela aba Actions. |
| Check vermelho no PR | Lint, formatação ou build falhou | Abrir o check → ver o passo vermelho → rodar o mesmo comando localmente (`npm run lint`, `npm run format:check` ou `npm run build`). |
| Site sem estilo ou sem fontes | Caminho base errado | Rodar o Deploy à mão. Ele lê de novo o caminho no Pages. |
| Domínio não abre | DNS ainda propagando ou registro errado | `dig jordandata.com.br +short`. Mudanças levam de minutos a algumas horas. |
| "Enforce HTTPS" desabilitado | Certificado ainda sendo emitido | Esperar (até 24 h) e voltar em Settings → Pages. |

## Plano B: deploy sem Actions

Se as Actions ficarem indisponíveis por muito tempo, dá para publicar da própria máquina:

1. Settings → Pages → Source: **Deploy from a branch** → branch `gh-pages`.
2. Instalar o pacote `gh-pages` (`npm install -D gh-pages`) e criar o script `"deploy": "vite build && gh-pages -d dist"`.
3. Rodar `npm run deploy`.

Quando as Actions voltarem, desfaça o passo 1 (Source: **GitHub Actions**).
