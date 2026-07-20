# MAPA GERAL DA METODOLOGIA

## 1. OBJETIVO
Prover a visão macro de como os Estados e Transições se conectam com a camada prática final: as Intervenções e Protocolos O.N.D.A.

## 2. ESCOPO
Mapeamento lógico e linear (Origem -> Destino -> Ferramenta -> Produto Final).

## 3. DEFINIÇÕES
- **Protocolos de Ativação Futuros**: O pacote de áudios, exercícios e tarefas (features do aplicativo) que materializam as intervenções. (A serem desenvolvidos em etapas futuras).

## 4. VERSÃO E HISTÓRICO
- **Versão:** 1.0.0
- **Histórico de Alterações:**
  - 1.0.0: Primeira versão do mapa de roteamento estratégico da metodologia.

## 5. REFERÊNCIAS UTILIZADAS
- `Biblioteca_Estados.md`
- `Biblioteca_Transicoes.md`

---

## O MAPA DO SISTEMA

Abaixo está o racional que ditará todo o comportamento do software e da Inteligência Artificial quando a plataforma for construída:

### ROTA A: O FREIO (Downgrade de Ativação)
- **Estado Atual:** Hipervigilância (Nervoso, Acelerado, Sobrecarga)
- **Transição (Estado Desejado):** Prontidão Competitiva
- **Ativações Possíveis:** Respirações com foco na expiração (Suspiro Fisiológico Duplo, 4-7-8), Redução de estímulos visuais periféricos (Fechamento visual).
- **Protocolos de Ativação Futuros (Nomes sugeridos para backlog):** Protocolo RESET, Protocolo CALIBRAGEM.

### ROTA B: O ACELERADOR (Upgrade de Ativação)
- **Estado Atual:** Letargia (Desanimado, Apatia, Frio, Lento)
- **Transição (Estado Desejado):** Prontidão Competitiva
- **Ativações Possíveis:** Respirações cíclicas rápidas, Foco nas inalações, Movimentos proprioceptivos ativos, Músicas de altos BPMs.
- **Protocolos de Ativação Futuros (Nomes sugeridos para backlog):** Protocolo IGNITION (ATIVAÇÃO), Protocolo ACORDA.

### ROTA C: A LIBERTAÇÃO TÉCNICA (Troca de Foco)
- **Estado Atual:** Hipercontrole (Travado, Choking, Pensando na mecânica do movimento)
- **Transição (Estado Desejado):** Instinto Automatizado / Flow
- **Ativações Possíveis:** Transferência de Foco de Atenção (Internal -> External Cues). Instruções baseadas em analogias de resultado e não em correções de ângulo corporal.
- **Protocolos de Ativação Futuros (Nomes sugeridos para backlog):** Protocolo PRESENÇA, Protocolo SOLTAR.

### ROTA D: O RECARREGAMENTO TOTAL
- **Estado Atual:** Fadiga Decisória / Esgotamento Pós-Ação
- **Transição (Estado Desejado):** Recuperação Parassimpática / Deep Rest
- **Ativações Possíveis:** NSDR (Non-Sleep Deep Rest), Escaneamento Corporal, Supressão luminosa e auditiva, Respiração cadenciada em frequências baixas.
- **Protocolos de Ativação Futuros (Nomes sugeridos para backlog):** Protocolo DEEP REST, Protocolo RECOVERY.

### ROTA E: O MERGULHO
- **Estado Atual:** Prontidão Competitiva
- **Transição (Estado Desejado):** Flow Absoluto (Imersão Somatossensorial)
- **Ativações Possíveis:** Estreitamento visual, Desengajamento de distrações, Fixação em âncoras pessoais, Engajamento de desafio claro.
- **Protocolos de Ativação Futuros (Nomes sugeridos para backlog):** Protocolo THE ZONE, Protocolo ENTRADA EM CAMPO.

---

**Nota Arquitetural de Software (Para implementação futura):**
O sistema (IA ou formulário) sempre identificará o `Estado Atual` (Origem). Se o usuário está na Origem "X", e o Contexto dita que a atividade ocorrerá em 10 minutos, o Destino "Y" é definido, invocando a Rota correspondente. A IA servirá apenas como o *Roteador* deste mapa.
