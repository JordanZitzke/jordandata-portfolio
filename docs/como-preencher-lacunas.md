# Como preencher as lacunas

O site nunca inventa conteúdo. Onde falta informação aparece um marcador entre colchetes, como `[preencher]`. Este guia mostra como achar cada lacuna e o que colocar no lugar.

## 1. Achar todas as lacunas

```bash
# no HTML (textos escritos à mão)
grep -n "\[preencher\|\[Projeto\|\[Pergunta\|\[Achado\|\[resultado\|\[o que" index.html

# no profile.json: o build lista cada campo vazio
npm run build
```

O build mostra avisos assim:

```
[profile] "education.1.text" está vazio em data/profile.json
```

O caminho `education.1.text` quer dizer: lista `education`, item de posição 1 (a contagem começa em 0, então é o **segundo** item), campo `text`.

## 2. Lacunas atuais no `index.html`

| Onde | Marcador | O que colocar |
|---|---|---|
| Card **AutoMarket Analytics** | `Achado principal: [preencher ao fim da análise]` | A conclusão do modelo em uma frase, com número. Ex.: *"Quilometragem explica X% da variação do preço"*. |
| Card do **projeto de futebol** | `[Projeto de futebol]`, `[Pergunta de negócio…]`, `[preencher]` | Nome, pergunta de negócio e achado. Se o projeto ainda não começou, remova o card inteiro em vez de deixar só placeholder. |
| Card **OnionNet** | `[resultado da dissertação, em uma frase]` | O resultado principal da dissertação. Ex.: a métrica (PCC, RMSE) comparada ao baseline. |
| Seção **02 — Como cada case é contado** | `[Achado escrito como frase…]` e `Recomendação: […]` | É um **exemplo** do formato. Pode ficar como está até existir um case real; quando existir, troque pelo gráfico real dele. |

### Como escrever um bom achado

- **Uma frase, com número e comparação.** Ex.: *"O modelo erra 12% menos que a média de preço por marca"*.
- **Título do gráfico = conclusão**, não descrição: escreva *"Quilometragem pesa mais no preço que o ano"*, não *"Importância das variáveis"*.
- **Recomendação = o que muda na decisão.** Ex.: *"Precificar pela quilometragem antes do ano do modelo"*.
- Sem o número? Deixe `[preencher]`. Placeholder visível é melhor que número inventado.

## 3. Lacunas no `data/profile.json`

Qualquer campo pode ficar vazio (`""`): o site mostra `[preencher]` e o build avisa. Para preencher, edite o valor entre aspas. Veja o [guia do perfil](como-atualizar-perfil-e-cv.md) para o significado de cada campo.

## 4. Conferir e publicar

```bash
npm run dev        # confere na tela
npm run build      # deve terminar sem avisos [profile]
git switch -c docs/preenche-lacunas
git commit -am "feat: preenche achado do AutoMarket"
git push -u origin docs/preenche-lacunas
```

Abra o PR, espere o check verde e faça o merge.
