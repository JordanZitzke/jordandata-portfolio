# Como adicionar um projeto

Este tutorial muda conforme o site evolui. Veja em que fase o site está:

| Fase | Como o projeto entra | Status |
|---|---|---|
| Antes | Card escrito à mão no `index.html` | substituído |
| **Hoje** (Etapa 4) | Um objeto no `data/projects.local.json` | ✅ em uso |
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

## Hoje: um objeto no `data/projects.local.json`

Os cards são gerados no build a partir desse arquivo (código em `src/js/render/projects.js`). Não precisa mexer no HTML.

### 1. Criar a branch

```bash
git switch main && git pull
git switch -c feat/projeto-<nome-curto>
```

### 2. Acrescentar o projeto na lista

Abra `data/projects.local.json`, copie um objeto inteiro (de `{` até `}`), cole no fim da lista (lembre da vírgula entre os objetos) e edite:

```json
{
  "slug": "nome-curto-sem-acento",
  "title": "Nome do projeto",
  "track": "analytics",
  "status": "in-progress",
  "progress": "Sprint 1/4",
  "question": "Pergunta de negócio que o projeto responde?",
  "summary": "Uma frase sobre o que foi feito (opcional).",
  "finding": "",
  "recommendation": "",
  "stack": ["Python", "SQL"],
  "links": { "repo": "", "dashboard": "", "api": "" },
  "cover": { "type": "bar" },
  "charts": [],
  "featured": true,
  "order": 4,
  "updated": "2026-12-08"
}
```

| Campo | Obrigatório | Valores / efeito no site |
|---|---|---|
| `slug` | sim | identificador único, só minúsculas, números e hífen; vira a URL do case: `/projetos/<slug>/` |
| `title` | sim | título do card |
| `track` | sim | `analytics` (Análise de Dados) ou `data-science` (Ciência de Dados) |
| `status` | sim | `in-progress` (chip laranja) ou `done` (chip verde) |
| `question` | sim | primeira frase do card |
| `progress` | não | aparece no chip: "Em andamento · Sprint 1/4" |
| `summary` | não | frase depois da pergunta |
| `finding` | não | vazio mostra "[em andamento]"; se o projeto está `done` e vazio, mostra "[preencher]" e avisa no terminal |
| `stack` | não | lista de tecnologias (só o que foi usado de verdade) |
| `cover` | não | miniatura do card; veja "Miniatura com dados reais" abaixo |
| `order` | não | posição do card (1 = primeiro) |
| `recommendation` | não | aparece no topo da página do case, ao lado do achado |
| `links.repo` / `.dashboard` / `.api` | não | botões na página do case; `repo` também vira "Repositório" no card |
| `charts` | não | gráficos da página do case; veja "Página do case" abaixo |
| `updated` | não | data `AAAA-MM-DD`; aparece como "Atualizado em …" no case |

`featured` fica no arquivo para uso futuro.

Se um projeto estiver inválido (faltou campo obrigatório ou valor errado em `track`/`status`), ele **não aparece** e o terminal mostra o motivo, por exemplo:

```
[projetos] "meu-projeto" ignorado: falta "question"
```

O resto do site continua funcionando.

### Miniatura com dados reais

A miniatura é desenhada no build com o [Observable Plot](https://observablehq.com/plot/) a partir de um CSV do projeto. O SVG sai pronto no HTML (nenhum JS a mais no site).

1. Salve o CSV em `data/projects/<slug>/charts/cover.csv` (primeira linha = nomes das colunas; números com ponto decimal, ex.: `0.31`).
2. Aponte para ele no `cover` do projeto:

| `cover.type` | Desenho | Campos |
|---|---|---|
| `line` | linha; com `z`, uma linha por série, a de `highlight` em azul e as outras em cinza | `x`, `y`, `z` (opcional), `highlight` |
| `bar` | barras na ordem do CSV; a barra cujo `x` é igual a `highlight` fica azul | `x` (categoria), `y` (valor), `highlight` |
| `scatter` | pontos azuis + linha de tendência tracejada | `x`, `y` |

Exemplo (preço médio por idade do carro, uma série):

```json
"cover": { "type": "line", "data": "charts/cover.csv", "x": "idade", "y": "preco" }
```

```csv
idade,preco
0,[preencher]
1,[preencher]
```

Sem `cover.data`, o card usa um desenho provisório do tipo escolhido. Se o arquivo não existir ou uma coluna não bater, o terminal avisa (`[projetos] miniatura de "<slug>" ignorada: ...`) e o desenho provisório é usado.

### Página do case

Cada projeto ganha uma página em `/projetos/<slug>/`, e o card ganha o link "Ler case". O texto vem de `data/projects/<slug>/case.pt.md`, em Markdown, seguindo o PACE:

```markdown
## Plan · Problema e pergunta de negócio
Quem decide o quê com a resposta.

## Analyze · Dados e limpeza
Fonte, volume, problemas encontrados.

<!-- chart:feature-importance -->

## Construct · Método e modelo
Baseline, métrica escolhida e por quê.

## Execute · Achados, recomendação e próximos passos
O que muda na decisão, limitações, próximos passos.
```

- Comece os títulos com `##` (o `#` é o nome do projeto, já no topo da página).
- `<!-- chart:<id> -->` numa linha sozinha coloca ali o gráfico com aquele `id`. Gráfico que não for citado no texto vai para o fim, na seção "Gráficos".
- Sem `case.pt.md`, a página mostra o esqueleto PACE com `[preencher]`.

Cada gráfico é um objeto em `charts`, com os dados em `data/projects/<slug>/charts/`:

```json
{
  "id": "feature-importance",
  "title": "Quilometragem pesa mais no preço que o ano do modelo",
  "subtitle": "Importância das variáveis no modelo XGBoost",
  "type": "barX",
  "data": "charts/feature_importance.csv",
  "x": "importance",
  "y": "feature",
  "highlight": "Quilometragem",
  "format": "number",
  "source": "Kaggle — <nome do dataset>"
}
```

| `type` | Desenho | `x` / `y` |
|---|---|---|
| `barX` | barras horizontais (ranking, importância) | `x` = valor, `y` = categoria |
| `barY` | barras verticais, na ordem do CSV | `x` = categoria, `y` = valor |
| `line` | linha; com `z`, uma linha por série e rótulo no fim de cada uma | `x` = tempo/eixo, `y` = valor |
| `scatter` | pontos + tendência tracejada | `x`, `y` numéricos |

- `title` é a **conclusão** do gráfico, não a descrição. A descrição vai no `subtitle`.
- `highlight`: o valor que fica em azul (categoria, série ou ponto); o resto fica cinza.
- `format`: `number` (0,31), `percent` (0.31 → 31%) ou `brl` (R$ 45.000).
- `source` é obrigatório na prática: sem ele aparece "Fonte: [preencher]" e o build avisa.
- O `data` pode ser `.csv` ou `.json` (lista de objetos).

O gráfico sai pronto no HTML, com tabela de dados em "Ver dados em tabela" e o valor de cada ponto ao passar o mouse.

### 3. Conferir

```bash
npm run dev      # card em http://localhost:5173/#projetos e case em /projetos/<slug>/
npm run build    # avisos de projeto aparecem aqui também
```

O `npm run dev` recarrega a página sozinho quando você salva o JSON, o `case.pt.md` ou um CSV. Confira em tela larga e estreita: a grade de cards se reorganiza sozinha.

### 4. Commit e PR

```bash
git add data/projects.local.json data/projects/
git commit -m "feat: adiciona projeto <nome>"
git push -u origin feat/projeto-<nome-curto>
```

Abra o PR, espere o check **Lint e build** ficar verde e faça o merge. O deploy publica sozinho.

---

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

O `portfolio.json` usa o mesmo formato dos objetos do `projects.local.json`. Exemplo:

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

O formato do `case.pt.md` e dos gráficos é o mesmo da seção "Página do case" acima.
