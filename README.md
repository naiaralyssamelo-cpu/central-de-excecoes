# Central de Exceções · Case Operações

Protótipo construído para o **Desafio AI-First** do processo seletivo da GoGroup (Problema 2 · Operações): priorizar, investigar e resolver pedidos com exceção, com um **agente de IA trabalhando** num problema real.

> Case de seleção. Não é um sistema oficial da Gocase/GoGroup.

## O que a solução faz

O site tem 4 abas:

| Aba | Para quem | O que mostra |
|---|---|---|
| **Diagnóstico** | Liderança | Princípios, dinheiro em risco e quanto a solução recupera, mapa dos 100% das exceções, Pareto das causas raiz, matriz esforço × impacto, plano de ação, premissas e observações |
| **Fila do dia** | Time de Operações | Casos que precisam do time, na ordem *SLA estourado → dinheiro em risco*, com o lote que cabe na capacidade de hoje; a lista *Aguardando o cliente* (cada caso com data-limite e o que acontece sem resposta) e as *Cobranças às transportadoras* |
| **Agente** | Time de Operações | Escolhe um caso → o agente investiga e escreve as mensagens → o time revisa e aprova quando a ação tem custo ou risco. **Pergunte ao agente**: o time tira dúvidas sobre um caso, as regras ou o que o agente fez, e ele responde só com os dados da Central. Em `/agente/diario`: o que o agente fez no Dia 1 (os 2.000 clientes avisados). Em `/agente/auditoria`: amostra semanal de 10 casos que o agente resolveu sozinho e o histórico de tudo o que ele fez |
| **Consultas rápidas** | Time de Operações | Princípios, quem resolve, o que fazer em cada tipo de exceção, regras, fluxogramas BPMN e perguntas frequentes |

## Como o agente funciona

**O código decide, a IA escreve e o time age nas ações com custo ou risco.**

1. **Regras (código):** `lib/fluxograma.mjs` decide o caminho de cada exceção (11 tipos). É regra fixa: o mesmo caso sempre recebe o mesmo caminho.
2. **IA (Google Gemini):** `app/api/agente/route.js` envia o caso e o caminho já decidido. A IA investiga e escreve a mensagem ao cliente, a cobrança à transportadora e o próximo passo do time. Ela **não muda o caminho**, não promete nada fora das regras e não inventa dados (usa marcadores como `[nova data de entrega]`).
3. **Time:** nos casos com custo ou risco, revisa, edita e aprova. O botão *Aprovar* fica travado enquanto houver um marcador sem preencher. Casos com sinais de fraude vão para revisão humana antes de qualquer reenvio. Nos casos só de informação, o agente age sozinho, e uma amostra semanal é auditada (regra, dados, tom e resultado).

Cada caso cai em um de 3 grupos, pelo **risco da ação** (`nivelDeResolucao` em `lib/fluxograma.mjs`):

| Grupo | Critério |
|---|---|
| **Só o agente** | Só informação: avisar, lembrar ou cancelar o que não foi pago |
| **Agente + confirmação do time** | Mexe com dinheiro, estoque ou terceiros, mas a regra já decidiu: o agente prepara, uma pessoa confere e confirma |
| **Só o time** | Depende de algo que a IA não verifica com segurança (foto que pode ser gerada por IA, caixa vazia) ou exige produção |

Nos testes, a IA sozinha quebrou regras em 2 de 4 casos. Por isso o código passou a mandar avisos específicos de cada caso junto com as instruções (`lib/instrucoes-agente.mjs`).

Princípios que guiaram as decisões (`lib/principios.mjs`):

1. **O cliente nunca fica no escuro**
2. **Transparência:** cada decisão tem rastro (dados → regra → caminho)
3. **O código decide, a IA escreve e o time age nas ações com custo ou risco**
4. **Apagar o incêndio e prevenir os próximos**

## Estrutura

```
app/                  páginas (4 abas) e a rota do agente (app/api/agente)
components/           partes das telas
lib/regras.mjs        parâmetros e calendário de dias úteis
lib/fluxograma.mjs    caminho de cada exceção + causa raiz
lib/instrucoes-agente.mjs   instruções da IA e avisos por caso
lib/principios.mjs    os 4 princípios (fonte única para o site)
lib/historico-local.js      histórico e auditoria do agente (salvos no navegador)
lib/diario.mjs        o que o agente fez no Dia 1 em cada caso
lib/contexto-pergunta.mjs   o que a IA pode usar no "Pergunte ao agente"
scripts/preparar-dados.mjs  motor: aplica as regras e gera dados/processado/
docs/bpmn/            fluxogramas BPMN 2.0 (abrem no bpmn.io ou no Bizagi)
```

## Sobre os dados

Os dados originais e o enunciado do desafio **não estão neste repositório**, por respeito à regra do desafio de não compartilhá-los. O repositório tem só o resultado já processado que o site precisa para funcionar (`dados/processado/`). Numa operação real, essa base ficaria num banco com acesso controlado.

O agente recebe apenas os dados do caso, sem nome nem contato do cliente. Nenhuma mensagem é enviada de verdade, e o histórico do agente fica salvo só no navegador (o protótipo não tem banco de dados).

## Rodar localmente

Requer Node.js 20 ou mais novo.

```bash
npm install
npm run dev
```

Para o agente funcionar, crie um arquivo `.env.local` com a sua chave do Gemini (ele nunca vai para o GitHub):

```
GEMINI_API_KEY=sua-chave
```

Com os CSVs originais em `dados/`, `npm run dados` refaz toda a análise.

## Tecnologia

Next.js · React · Tailwind CSS · Google Gemini API · bpmn-js · Vercel. Construído com Claude Code.
