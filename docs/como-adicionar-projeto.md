# Como adicionar um projeto

Há dois jeitos, e os dois usam o mesmo formato de dados:

| Jeito | Quando usar |
|---|---|
| **Automático pelo GitHub** (recomendado) | O projeto tem repositório público. Você só mexe no repositório do projeto; o site se atualiza sozinho. Ver ["Automático pelo GitHub"](#automático-pelo-github). |
| Manual, no `data/projects.local.json` | Projeto sem repositório público (ex.: pesquisa, trabalho fechado), ou para rascunhar antes de criar o repositório. |

Se um projeto existir nos dois lugares com o mesmo `slug`, **vale o do GitHub**.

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

## Manual: um objeto no `data/projects.local.json`

Também é a referência de todos os campos, que valem igual para o `portfolio.json` do modo automático.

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

### Versão em inglês

Cada projeto também aparece em `/en/` (card e página do case em `/en/projetos/<slug>/`). Para traduzir:

- No objeto do projeto (ou no `portfolio.json`), um bloco `"en"` com os textos em inglês. Só o que muda; o que faltar aparece em português:

```json
"en": {
  "title": "AutoMarket Analytics",
  "question": "How much is a used car worth, and what weighs most on its price?",
  "summary": "Regression model served via an API and monitored in a dashboard.",
  "finding": "",
  "recommendation": "",
  "progress": "Sprint 2/6",
  "charts": [
    { "id": "feature-importance", "title": "Mileage weighs more on price than model year", "subtitle": "...", "source": "..." }
  ]
}
```

- Gráficos em `en.charts` são casados pelo `id` (os dados e o tipo vêm do original).
- Texto do case em inglês: `case.en.md`, ao lado do `case.pt.md`, no mesmo formato. Sem ele, a página em inglês mostra o esqueleto PACE e um link para o case em português.
- Números nos gráficos em inglês saem no padrão americano (`0.31`, `R$45,000`).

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

## Automático pelo GitHub

1. No repositório do projeto (público), adicione o tópico **`portfolio`**: página do repo → ⚙️ ao lado de *About* → *Topics*.
2. Crie a pasta `portfolio/` na raiz do repositório:

```
meu-projeto/
└── portfolio/
    ├── portfolio.json   # metadados (obrigatório): mesmo formato de um objeto do projects.local.json
    ├── case.pt.md       # texto do case em PACE (opcional; sem ele, aparece o esqueleto)
    ├── case.en.md       # versão em inglês (opcional)
    └── charts/          # dados da miniatura e dos gráficos (csv ou json)
```

3. Faça push no repositório do projeto. O site busca os projetos **uma vez por dia** (06:00, horário de Brasília) e a cada deploy. Para publicar na hora: no repositório do site, aba *Actions* → *Deploy* → *Run workflow*.

O que o site faz sozinho:

- `links.repo` vazio vira o endereço do repositório; `updated` vazio vira a data do último push.
- Só baixa os arquivos citados no `portfolio.json` (`cover.data` e `charts[].data`), e só com caminhos simples dentro de `portfolio/` (ex.: `charts/preco.csv`). Caminho com `..` é recusado.
- `portfolio.json` inválido: o projeto é ignorado com um aviso no log do *Deploy*, e o resto do site sai normal.
- Se a API do GitHub falhar, o site é publicado com o `data/projects.local.json`.

Para conferir no seu computador antes de esperar o deploy:

```bash
npm run sync    # baixa para data/generated/ (pasta fora do git)
npm run dev
```

Exemplo de `portfolio/portfolio.json`:

```json
{
  "slug": "automarket-analytics",
  "title": "AutoMarket Analytics",
  "track": "data-science",
  "status": "in-progress",
  "progress": "Sprint 2/6",
  "question": "Quanto vale um carro usado, e o que mais pesa no preço?",
  "summary": "Modelo de regressão servido via API e acompanhado em dashboard.",
  "finding": "",
  "recommendation": "",
  "stack": ["Python", "PostgreSQL", "XGBoost", "FastAPI"],
  "links": { "repo": "", "dashboard": "", "api": "" },
  "cover": { "type": "line", "data": "charts/cover.csv", "x": "idade", "y": "preco" },
  "charts": [],
  "order": 1
}
```

Quando o projeto entrar pelo GitHub, apague o objeto dele do `data/projects.local.json` (ou deixe: o do GitHub tem prioridade).
