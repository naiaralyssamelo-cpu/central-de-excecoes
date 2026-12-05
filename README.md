# Central de Exceções · Case Operações

Protótipo construído para o **Desafio AI-First** do processo seletivo da GoGroup (Problema 2 · Operações): priorizar, investigar e resolver pedidos com exceção, com um **agente de IA trabalhando** num problema real.

> Case de seleção. Não é um sistema oficial da Gocase/GoGroup.

## O que a solução faz

O site tem 4 abas:

| Aba | Para quem | O que mostra |
|---|---|---|
| **Diagnóstico** | Liderança | Dinheiro em risco, mapa dos 100% das exceções, Pareto das causas raiz, matriz esforço × impacto e plano |
| **Fila do dia** | Time de Operações | Casos que precisam de uma pessoa, na ordem *SLA estourado → dinheiro em risco*, com o lote que cabe na capacidade de hoje |
| **Agente** | Time de Operações | Escolhe um caso → o agente investiga e escreve as mensagens → uma pessoa revisa, edita e aprova |
| **Consultas rápidas** | Time de Operações | Princípios, quem resolve, o que fazer em cada tipo de exceção, regras, fluxogramas BPMN e perguntas frequentes |

## Como o agente funciona

**O código decide, a IA escreve, uma pessoa aprova.**

1. **Regras (código):** `lib/fluxograma.mjs` decide o caminho de cada exceção (11 tipos). É regra fixa: o mesmo caso sempre recebe o mesmo caminho.
2. **IA (Google Gemini):** `app/api/agente/route.js` envia o caso e o caminho já decidido. A IA investiga e escreve a mensagem ao cliente, a cobrança à transportadora e o próximo passo do time. Ela **não muda o caminho**, não promete nada fora das regras e não inventa dados (usa marcadores como `[nova data de entrega]`).
3. **Pessoa:** revisa, edita e aprova. O botão *Aprovar* fica travado enquanto houver um marcador sem preencher. Casos com sinais de fraude vão para revisão humana antes de qualquer reenvio.

Cada caso cai em um de 3 grupos, pelo **risco da ação** (`nivelDeResolucao` em `lib/fluxograma.mjs`):

| Grupo | Critério |
|---|---|
| **Só o agente** | Só informação: avisar, lembrar ou cancelar o que não foi pago |
| **Agente + confirmação do time** | Mexe com dinheiro, estoque ou terceiros, mas a regra já decidiu: o agente prepara, uma pessoa confere e confirma |
| **Só o time** | Depende de algo que a IA não verifica com segurança (foto que pode ser gerada por IA, caixa vazia) ou exige produção |

Nos testes, a IA sozinha quebrou regras em 2 de 4 casos. Por isso o código passou a mandar avisos específicos de cada caso junto com as instruções (`lib/instrucoes-agente.mjs`).

Princípio que guia tudo: **o cliente nunca fica no escuro**.

## Estrutura

```
app/                  páginas (4 abas) e a rota do agente (app/api/agente)
components/           partes das telas
lib/regras.mjs        parâmetros e calendário de dias úteis
lib/fluxograma.mjs    caminho de cada exceção + causa raiz
lib/instrucoes-agente.mjs   instruções da IA e avisos por caso
scripts/preparar-dados.mjs  motor: aplica as regras e gera dados/processado/
docs/bpmn/            fluxogramas BPMN 2.0 (abrem no bpmn.io ou no Bizagi)
```

## Sobre os dados

Os dados originais e o enunciado do desafio **não estão neste repositório**, por respeito à regra do desafio de não compartilhá-los. O repositório tem só o resultado já processado que o site usa (`dados/processado/`).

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
