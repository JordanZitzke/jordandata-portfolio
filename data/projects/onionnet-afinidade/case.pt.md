## Plan · Problema e pergunta de negócio

Levar um medicamento novo ao mercado custa, em média, US$ 1,3 bilhão, e medir em laboratório a afinidade entre uma proteína-alvo e uma molécula candidata é um dos gargalos desse caminho. **Funções de escore** estimam essa afinidade no computador e ordenam os candidatos de uma triagem virtual. Na prática, é uma regressão cujo ranking decide onde o dinheiro do laboratório vai ser gasto.

A pergunta da dissertação: **acrescentar à entrada de uma CNN de referência (OnionNet) informações explícitas de interação molecular, como contatos hidrofóbicos e ligações de hidrogênio, melhora a previsão?** E, tão importante quanto: como saber se um ganho é real ou só sorte do treinamento?

## Analyze · Dados e limpeza

- **Fonte:** PDBbind v2020, com 19.443 complexos proteína-ligante.
- **Limpeza:** removi as medidas em IC50, que dependem da condição do experimento. Sobraram **12.253 complexos**, preparados por um pipeline de ETL molecular (Open Babel, com RDKit de reserva). As falhas vão para um log sem interromper o lote.
- **Divisão:** 10.968 para treino, 1.000 para validação e 285 para teste. O teste é o **CASF-2016**, o benchmark oficial da área, separado do treino.
- **Sem vazamento:** o `StandardScaler` é ajustado só com treino e validação, e a época salva depende só da perda de validação.

## Construct · Método e modelo

- **Entrada:** cada complexo vira uma matriz 64 × 60 (3.840 features): contagens de contatos por par de elementos em 60 cascas de distância. Os canais novos marcam só os pares hidrofóbicos e as ligações de hidrogênio, anotados com o PLIP.
- **Cinco configurações** com a mesma arquitetura e os mesmos hiperparâmetros. Só muda a entrada (Hidrofóbico, Hbond, Merge) ou a parte densa (MergeDense). É uma comparação controlada contra o **Baseline**.
- **Métrica:** correlação de Pearson (R) no CASF-2016, a mesma usada para comparar métodos na literatura. RMSE como apoio.
- **Validação:** **10 treinamentos por configuração** (60 no total, 240 horas em CPU), porque uma execução só não separa efeito de ruído. As comparações usam teste t de Welch, d de Cohen e bootstrap pareado com 10.000 reamostragens, com correção de Holm para comparações múltiplas.

<!-- chart:ruido -->

## Execute · Achados, recomendação e próximos passos

**Achado principal: nenhuma modificação se separou do ruído.** Nas 4 comparações com o Baseline, todos os p ficaram acima de 0,50 e os efeitos foram negligíveis ou pequenos (|d| < 0,35). Nos ensembles, 9 das 10 diferenças tiveram intervalo de confiança contendo zero. A única exceção não sobreviveu à correção de Holm.

**O que funcionou: o ensemble.** Tirar a média das predições dos 10 modelos, que a análise estatística já exigia, aumentou o R em +0,016 a +0,021 **em todas as 5 configurações**, sem treinar nenhum modelo a mais. O melhor resultado (R = 0,792) fica perto dos melhores métodos publicados e bem acima de ferramentas clássicas da indústria, como o AutoDock Vina.

<!-- chart:benchmark -->

**Por que não houve ganho.** Auditando os scalers salvos, encontrei canais novos com 99,91% a 99,97% de zeros e z-scores de até ~109 para contagens unitárias: o sinal novo é raro demais para a padronização usada. A mesma auditoria derrubou uma sexta configuração: provei que os canais ponderados por eletronegatividade viravam cópias exatas do canal original depois da padronização (diferença da ordem de 1e-15). Ela foi descartada da análise.

**Recomendação.** Comparar modelos com várias execuções e teste estatístico, nunca com uma execução só, porque os ganhos publicados na área costumam ser do mesmo tamanho que o ruído. E aproveitar como ensemble os modelos que essa análise já produz: é um ganho garantido e sem custo.

**Limitações.**

- Só o _scoring power_ do CASF-2016 foi avaliado. Os outros três critérios do benchmark ficaram de fora.
- A divisão não controla a semelhança de sequência, então os valores absolutos são otimistas para alvos sem parecidos no treino.
- Com 10 execuções, efeitos muito pequenos podem passar despercebidos. Não ter significância não prova que os modelos são equivalentes.

**Próximos passos:** tratar as contagens raras antes da padronização (log, _clipping_, `MaxAbsScaler`) e testar pesos por átomo, como cargas parciais, em vez de pesos por elemento.
