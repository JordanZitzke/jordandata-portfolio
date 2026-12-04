# Como atualizar perfil e CV

Quase todo o texto pessoal do site vem de um único arquivo: **`data/profile.json`**. Mudou de emprego, terminou um curso, publicou um artigo? Edite esse arquivo. O HTML não precisa ser tocado.

## Regras do JSON

- Texto sempre entre aspas duplas: `"Python"`.
- Itens de lista separados por vírgula, **sem vírgula depois do último**.
- Campo sem informação: deixe `""` (o site mostra `[preencher]`).
- O `npm run dev` recarrega a página sozinho quando o arquivo é salvo. Se o JSON quebrar, o terminal mostra a linha do erro.

## Campos

### Dados básicos

| Campo | Aparece em |
|---|---|
| `name` | Rodapé |
| `location` | Bloco de fatos na abertura |
| `availability` | Selo verde na abertura |
| `email` | Seção de contato (link `mailto:`) |
| `links.github`, `links.linkedin` | Nav e contato |
| `links.cv` | Botões "Baixar CV" |
| `links.siteRepo` | Link "código no GitHub" do rodapé |

### Habilidades (`skills`)

Grupos com uma lista de itens. Só entra ferramenta usada de verdade em trabalho ou projeto.

```json
{ "group": "Dados & análise", "items": ["Python", "SQL", "Pandas"] }
```

### Experiência e formação (`experience`, `education`)

Mesma estrutura nas duas listas. A ordem do arquivo é a ordem do site (mais recente primeiro).

```json
{
  "period": "2024 — atual",
  "title": "Pesquisador e Desenvolvedor em Deep Learning",
  "org": "Combi-Lab",
  "text": "Uma ou duas frases com o resultado, com número."
}
```

Dica para o `text`: comece pelo resultado (*"PCC 0,77 em benchmark público"*), não pela tarefa (*"Responsável por treinar modelos"*).

### Publicações (`publications`)

```json
{ "title": "Título do artigo", "venue": "IEEE Frontiers in Education Conference (FIE)", "year": "2024", "url": "https://doi.org/..." }
```

Use o link do **DOI** quando houver. Sem link, deixe `"url": ""` e o título aparece sem link.

### Certificações e cursos (`certifications`)

```json
{ "name": "Foundations of Data Science", "issuer": "Google · Coursera", "year": "2026", "url": "https://coursera.org/verify/..." }
```

- Coloque o link de **verificação** do certificado (Coursera, NVIDIA e Udemy têm). Sem link, deixe `""`.
- Ordem: mais recente e mais relevante para dados primeiro.
- Os PDFs dos certificados ficam na pasta `cv/` local, **fora do Git**: alguns têm dados pessoais (CPF).

## Atualizar o CV em PDF

O PDF do CV **não fica no repositório**. Ele está no Google Drive, e o site só guarda o link (`links.cv`). Para atualizar:

1. Abra o arquivo no Google Drive.
2. Clique com o botão direito → **Gerenciar versões** (em algumas versões do Drive fica dentro de **Informações do arquivo**) → **Enviar nova versão**, e escolha o PDF novo.
3. Pronto. O link continua o mesmo, então o site já entrega o CV novo, sem commit nem deploy.

> Atenção: não apague o arquivo e envie outro, porque isso cria um link novo e o botão do site quebra. Use sempre "Gerenciar versões".

## Publicar

```bash
git switch main && git pull
git switch -c docs/atualiza-perfil
# edite data/profile.json
npm run build                       # confira se não há avisos [profile] inesperados
git commit -am "docs: atualiza experiência no perfil"
git push -u origin docs/atualiza-perfil
```

Abra o PR, espere o check verde e faça o merge.
