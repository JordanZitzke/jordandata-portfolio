# Como adicionar um projeto

Este tutorial muda conforme o site evolui. Veja em que fase o site está:

| Fase | Como o projeto entra | Status |
|---|---|---|
| **Hoje** | Card escrito à mão no `index.html` | ✅ em uso |
| Etapa 4 | Um objeto no `data/projects.local.json` | a fazer |
| Etapa 7 | Automático: repositório com o tópico `portfolio` + pasta `portfolio/` | a fazer |

Quando uma fase nova entrar, este arquivo é atualizado no mesmo PR.

---

## Antes de escrever: o roteiro do projeto

Recrutadores leem o card em poucos segundos. Responda estas perguntas antes de mexer no código:

1. **Pergunta de negócio:** quem decide o quê com a resposta? Ex.: *"Quanto vale um carro usado, e o que mais pesa no preço?"*. Evite *"Fiz um modelo de X"*.
2. **Trilha:** `Análise de Dados` ou `Ciência de Dados`.
3. **Status:** em andamento (com sprint, se tiver) ou concluído.
4. **Achado principal, em uma frase:** a conclusão, com número. Se ainda não existe, deixe `[preencher]`. **Nunca invente número.**
5. **Stack:** só o que foi usado de verdade no projeto.
6. **Miniatura:** que formato de gráfico resume o projeto (linha, barras, dispersão)?

---

## Hoje: editar o card no `index.html`

### 1. Criar a branch

```bash
git switch main && git pull
git switch -c feat/projeto-<nome-curto>
```

### 2. Copiar um card existente

No `index.html`, procure a seção `<section id="projetos"`. Cada projeto é um bloco `<article class="card">…</article>` dentro de `<div class="cards">`. Copie um bloco inteiro e cole logo depois do último.

Modelo comentado:

```html
<article class="card">
  <!-- Miniatura: SVG simples, decorativo (aria-hidden) -->
  <div class="card__cover" aria-hidden="true">
    <svg viewBox="0 0 300 100" preserveAspectRatio="none">
      <path class="cover__axis" d="M0 98H300" />
      <!-- desenho do gráfico; veja "Miniaturas" abaixo -->
    </svg>
  </div>
  <div class="card__body">
    <div class="card__meta">
      <!-- Trilha -->
      <span class="status-chip status-chip--neutral">Ciência de Dados</span>
      <!-- Status: --progress (laranja) ou --done (verde) -->
      <span class="status-chip status-chip--progress">Em andamento · Sprint 1/4</span>
    </div>
    <h3 class="card__title">Nome do projeto</h3>
    <p class="card__text">Pergunta de negócio + uma frase sobre o que foi feito.</p>
    <p class="card__finding"><strong>Achado principal:</strong> [preencher]</p>
    <ul class="card__stack">
      <li>Python</li>
      <li>SQL</li>
    </ul>
  </div>
</article>
```

### 3. Miniaturas

O SVG usa um quadro de 300 × 100 (x vai de 0 a 300 e y de 0 a 100, com o 0 **no topo**). As classes já trazem as cores certas:

| Classe | Uso | Cor |
|---|---|---|
| `cover__axis` | linha do eixo | cinza claro |
| `cover__highlight` | série principal (linha) | azul de destaque |
| `cover__context` | série de comparação (linha) | cinza |
| `cover__bar--highlight` / `cover__bar` | barra destacada / barras comuns | azul / cinza |
| `cover__dot` + `cover__trend` | pontos e linha de tendência | cinza / azul |

Os 3 cards atuais servem de exemplo de linha, barras e dispersão. Copie o SVG do mais parecido e ajuste as coordenadas.

### 4. Conferir

```bash
npm run dev      # olhe o card em http://localhost:5173/#projetos
npm run lint
```

Confira em tela larga e estreita: a grade de cards se reorganiza sozinha.

### 5. Commit e PR

```bash
git add index.html
git commit -m "feat: adiciona projeto <nome>"
git push -u origin feat/projeto-<nome-curto>
```

Abra o PR, espere o check **Lint e build** ficar verde e faça o merge. O deploy publica sozinho.

---

## Etapa 4 (em breve): `data/projects.local.json`

Os cards passam a ser gerados a partir de uma lista em JSON, no mesmo formato do `portfolio.json` descrito abaixo. Adicionar um projeto será acrescentar um objeto nessa lista, sem mexer no HTML.

## Etapa 7 (em breve): automático pelo GitHub

1. No repositório do projeto, adicione o tópico **`portfolio`** (página do repo → ⚙️ ao lado de *About* → *Topics*).
2. Crie a pasta `portfolio/` na raiz do repositório:

```
meu-projeto/
└── portfolio/
    ├── portfolio.json   # metadados (obrigatório)
    ├── case.pt.md       # texto do case em PACE (obrigatório)
    ├── cover.svg        # opcional: miniatura do card
    └── charts/          # dados dos gráficos (csv ou json)
```

3. O deploy diário do site encontra o repositório e monta o card e a página do case sozinho. Projeto com `portfolio.json` inválido é ignorado com um aviso, e o site não quebra.

Exemplo de `portfolio.json`:

```json
{
  "slug": "automarket-analytics",
  "title": "AutoMarket Analytics",
  "track": "data-science",
  "status": "in-progress",
  "progress": "Sprint 2/6",
  "question": "Quanto vale um carro usado, e o que mais pesa no preço?",
  "finding": "",
  "recommendation": "",
  "stack": ["Python", "PostgreSQL", "XGBoost"],
  "links": { "repo": "https://github.com/JordanZitzke/automarket-analytics", "dashboard": "", "api": "" },
  "featured": true,
  "order": 1,
  "updated": "2026-12-03"
}
```

| Campo | Valores |
|---|---|
| `track` | `analytics` ou `data-science` |
| `status` | `in-progress` ou `done` |
| `finding` | vazio mostra "[em andamento]" |

Os detalhes (gráficos, `case.pt.md`) serão documentados aqui quando a Etapa 7 entrar.
