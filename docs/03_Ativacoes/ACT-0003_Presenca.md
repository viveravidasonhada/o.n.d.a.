# NOME DA ATIVAÇÃO: PRESENÇA (SOLTAR)

## 1. IDENTIFICAÇÃO
- **Nome:** Protocolo PRESENÇA
- **Código Interno:** ACT-0003
- **Versão:** 1.0.0
- **Objetivo Geral:** Facilitar a transição do estado de Hipercontrole para o estado de Instinto Automatizado / Flow por meio de direcionamento atencional externo.
- **Tempo Estimado:** 1 a 3 minutos
- **Categoria:** Foco / Visualização
- **Contexto de Utilização:** Imediatamente antes da execução de um gesto técnico (ex: bater um pênalti, entrar na onda, sacar no tênis) ou quando há ocorrência de *choking* (travamento).
- **Público-alvo:** Atletas em fases agudas de competição técnica.
- **Autor(es):** Equipe O.N.D.A.
- **Data de Criação:** 2026-07-19
- **Data da Última Revisão:** 2026-07-19
- **Status:** Aprovada
- **Versão Metodológica Base:** 1.0.0

## 2. POSICIONAMENTO METODOLÓGICO
- **Estado Atual atendido:** Hipercontrole (Travado, *Choking*, Pensando na mecânica do movimento).
- **Transição apoiada:** Hipercontrole → Instinto Automatizado / Flow (Rota C: A Libertação Técnica).
- **Objetivo da transição:** Quebrar a alça de feedback interno consciente (córtex pré-frontal tentando controlar músculos) e transferir a regência para o sistema motor automático (cerebelo / gânglios basais) por meio de foco externo (External Cues).
- **Contextos recomendados:** Momentos em que o atleta sente que "desaprendeu" a fazer algo simples por estar pensando demais em como fazer.
- **Contextos não recomendados:** Aprendizado de um novo fundamento técnico do zero (onde o foco interno é necessário).

## 3. INDICAÇÕES
- **Quando utilizar:** Sentimento de movimento "robótico", excesso de instrução tática causando paralisação, perda de fluidez.
- **Quando evitar:** Durante fases de correção postural ou ensino de um gesto motor completamente novo para um iniciante.
- **Pré-requisitos:** O gesto esportivo já deve ser mecanicamente dominado pelo atleta.
- **Contraindicações:** Nenhuma.
- **Observações importantes:** Esta intervenção baseia-se na Teoria do Foco Externo de Atenção de Gabriele Wulf. Nunca dar comandos focados nas partes do corpo do atleta, apenas no objetivo.

## 4. FUNDAMENTAÇÃO
- **Base científica e metodológica:** Teoria do Foco de Atenção Constrita e Hipótese de Ação Consciente (*Conscious Processing Hypothesis* / *Choking under pressure*). Foco externo reduz interferência consciente.
- **Nível de evidência (A a E):** O foco externo possui evidência forte (A) na literatura de aquisição de habilidades motoras. A estrutura completa da Ativação O.N.D.A. é uma construção metodológica própria baseada nessas evidências.
- **Limitações conhecidas:** Depende da capacidade do atleta de visualizar e engajar com a pista externa fornecida.
- **Hipóteses metodológicas:** Substituir a ordem "dobre o joelho a X graus" por "empurre o chão para trás" restaura a fluidez motora.
- **Referências bibliográficas:** Wulf, G. (Attentional focus and motor learning); Masters, R. (Implicit motor learning).

## 5. EXPERIÊNCIA DO ATLETA
- **Início:** Reconhecimento do padrão de travamento. O atleta é instruído a interromper a tentativa de controle muscular.
- **Condução:** Orientação puramente cognitiva de substituição de pensamento (substituir o "como fazer" pelo "qual é o alvo").
- **Encerramento:** Comando de execução simples, rápido e instintivo.
- **Registro:** Gravação silenciosa.
- **Feedback:** Pergunta pós-ação: "Como você está agora?" Opções: (Ainda travado / Mais fluido / Pronto para agir).

## 6. ESTRUTURA INTERNA (O CONTEÚDO)
- **Check-in inicial:** Uma única tela confirmando o "Estado Atual: Hipercontrole". Botão: "Começar Ativação".
- **Preparação:** Parada (reset motor). Quebrar o contato visual com o próprio corpo (olhar para o horizonte ou para o equipamento esportivo).
- **Aterramento:** Um suspiro rápido para liberar tensão no pescoço/braços.
- **Respiração:** Natural, sem foco nela para não criar uma nova variável interna.
- **Direcionamento da atenção:** Exclusivamente *Externo*. "Onde está o alvo?", "Sinta a prancha/raquete como extensão do corpo, não a sua mão".
- **Intervenção principal:** Troca do comando mecânico ("Girar quadril") por uma analogia de trajetória ("Atravessar o alvo", "Riscar a parede").
- **Integração:** Uma visualização em milissegundos do resultado já alcançado, não do caminho até lá.
- **Encerramento:** Palavra-chave de ancoragem (ex: "Solta", "Go", "Bum").
- **Registro da experiência:** Gravação do tempo da sessão e envio da telemetria.

## 7. COMPONENTES UTILIZADOS (OPCIONAIS/OBRIGATÓRIOS)
- [x] Áudio Guiado (curto e incisivo)
- [ ] Silêncio / Timer
- [x] Orientações Escritas (Microações)
- [ ] Visualizações Guiadas (do resultado)
- [ ] Auto-observação
- [x] Perguntas guiadas
- [ ] Outros: ___________

## 8. DADOS REGISTRADOS (PAYLOAD DO SISTEMA)
- **Ao iniciar:** `timestamp_start`, `id_activation` (ACT-0003).
- **Ao concluir:** `timestamp_end`, `duration`, `status`.
- **Transição e Estados:** `initial_state`, `final_state`, `recommended_transition`, `completed_transition`.
- **Feedback:** `user_feedback` (string: "Ainda travado", "Mais fluido", "Pronto para agir").

## 9. HISTÓRICO DE VERSIONAMENTO
- **v1.0.0:** Criação inicial e rascunho da estrutura metodológica para Rota C. Ajustes de padronização metodológica, payload e feedback. Status alterado para Aprovada.
