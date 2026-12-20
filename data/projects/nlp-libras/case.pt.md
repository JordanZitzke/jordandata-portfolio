## Plan · Problema e pergunta de negócio

O Brasil tem cerca de 9,7 milhões de pessoas com deficiência auditiva (IBGE, 2010). No ensino superior faltam intérpretes de Libras, e pedir um pela esfera federal envolve uma burocracia que não acompanha a agenda de aulas e eventos. A pandemia deixou isso evidente quando os eventos universitários passaram a ser remotos.

A Libras tem gramática própria. A **glosa** é a forma escrita dessa estrutura (`Isto é couro puro` → `ISTO SER COURO PURO`) e é o que alimenta os avatares que sinalizam o texto. A pergunta do projeto: **um modelo neural compacto consegue transformar a fala de um professor em glosa em tempo real, com qualidade próxima à do tradutor oficial e bem mais rápido que ele?**

## Analyze · Dados e limpeza

- **Não havia dataset pronto.** Montamos o corpus do zero com frases do AC/DC (Linguateca) e da Wikipédia.
- **Limpeza:** remoção de itens sem valor para a frase e corte em 42 caracteres, para que nenhuma frase fosse truncada na tokenização. Frases curtas também combinam com o caso de uso, que recebe a fala em blocos de 3 segundos.
- **Rótulos:** as glosas foram geradas pelo `vlibras-translate`, o tradutor por regras do VLibras. É uma escolha prática, com uma consequência que aparece no fim: o modelo aprende a imitar o VLibras.
- **Corpus final:** 91.995 pares, divididos em 73.596 para treino e 18.399 para validação. A avaliação final usa 999 frases.

## Construct · Método e modelo

- **Modelo:** T5-small (60 M parâmetros), ajustado com o `Seq2SeqTrainer` do Hugging Face. Ganhou de um modelo já treinado para tradução: com os mesmos 30 mil pares, o Helsinki-NLP ficou em BLEU 18,8 e o T5 em 56,4. A glosa é uma reescrita estrutural do próprio português, e o formato texto para texto do T5 se adapta melhor a isso.
- **O gargalo era o tokenizador.** O vocabulário do T5 foi feito principalmente em inglês e não tinha vários acentos do português. Acrescentei 26 tokens de diacríticos (32.100 → 32.126), redimensionei os embeddings e retreinei. Os espaços que sobraram depois dos acentos foram resolvidos com pós-processamento.
- **Métrica:** BLEU (sacreBLEU), a métrica padrão de tradução automática, e WER para o reconhecimento de fala.
- **7 experimentos** variando modelo de partida, corpus e épocas. O final partiu do melhor checkpoint anterior e treinou 20 épocas com taxa de aprendizado 2e-5 numa RTX 2080 Ti.

<!-- chart:modelos -->

- **Interpretador em tempo real:** duas threads ligadas por uma fila. Uma captura a fala do microfone em trechos de cerca de 3 s, e a outra transcreve com o Google Cloud Speech-to-Text e traduz com o T5. A gravação nunca espera a tradução.

## Execute · Achados, recomendação e próximos passos

**Qualidade:** o modelo final chegou a **BLEU 75,3** nas 999 frases. Mais dados não garantiram resultado melhor: os dois treinos com 120 mil pares ficaram em 70,3 e 69,9, abaixo do treino com 60 mil (73,8). O que pesou foi a qualidade do corpus revisado.

**Velocidade:** as mesmas 999 frases levaram **209 s no modelo e 1.335 s no VLibras**, 84% menos tempo.

<!-- chart:velocidade -->

**Tempo real:** do áudio à glosa, cada frase leva de 2,2 a 4,2 s (média de 3,1 s). A tradução responde em 0,8 s, e **74% do tempo está na transcrição**, feita pela API do Google. O código publicado traz uma adaptação com Whisper local, que roda em CPU, sem custo por minuto e sem mandar o áudio para fora, mas ela ainda não foi medida com as mesmas frases.

<!-- chart:latencia -->

**Recomendação.** O próximo investimento não é um modelo maior. A tradução já é rápida; o tempo está no reconhecimento de fala, e o teto de qualidade está na referência, que é gerada por regras.

**Limitações.**

- As glosas de referência vêm do VLibras, não de intérpretes. O BLEU mede o quanto o modelo concorda com o VLibras, e o projeto funciona na prática como uma destilação do tradutor por regras num modelo neural mais rápido.
- Na validação, com frases da mesma distribuição do treino, o BLEU chega a 92,4. A queda para 75,3 em frases novas mostra o tamanho real do problema de generalização.
- Vocabulário raro e números ainda falham (`TRAXER` no lugar de `TRAZER`, `508225` no lugar de `50825`).
- O WER (11,3%) foi medido em 10 frases, com um locutor e sem ruído.

**Próximos passos:** glosas validadas por intérpretes, avaliação com estudantes surdos, contexto entre os blocos de fala e reconhecimento de fala em streaming.

O trabalho virou dois artigos publicados na IEEE: [o sistema](https://ieeexplore.ieee.org/document/10892852) e [uma revisão sistemática da área](https://ieeexplore.ieee.org/document/10892982).
