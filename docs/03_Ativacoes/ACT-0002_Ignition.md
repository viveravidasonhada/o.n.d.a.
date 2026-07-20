# NOME DA ATIVAÇÃO: IGNITION (ATIVAÇÃO)

## 1. IDENTIFICAÇÃO
- **Nome:** Protocolo IGNITION
- **Código Interno:** ACT-0002
- **Versão:** 1.0.0
- **Objetivo Geral:** Facilitar a transição do estado de Letargia para o estado de Prontidão Competitiva por meio de uma intervenção breve de ativação fisiológica e corporal.
- **Tempo Estimado:** 2 a 4 minutos
- **Categoria:** Respiração / Movimento
- **Contexto de Utilização:** Manhãs de treino, imediatamente antes de aquecimentos quando a motivação estiver baixa, ou transições longas onde o corpo "esfriou".
- **Público-alvo:** Todos os atletas.
- **Autor(es):** Equipe O.N.D.A.
- **Data de Criação:** 2026-07-19
- **Data da Última Revisão:** 2026-07-19
- **Status:** Aprovada
- **Versão Metodológica Base:** 1.0.0

## 2. POSICIONAMENTO METODOLÓGICO
- **Estado Atual atendido:** Letargia (Desanimado, Apatia, Frio, Lento).
- **Transição apoiada:** Letargia → Prontidão Competitiva (Rota B: O Acelerador).
- **Objetivo da transição:** Estimular o sistema nervoso simpático, aumentar a frequência cardíaca, circulação sanguínea e liberação de adrenalina/noradrenalina.
- **Contextos recomendados:** Momentos prévios à exigência física intensa quando o estado reportado for de baixa energia.
- **Contextos não recomendados:** Quando o atleta já estiver ansioso, hipervigilante ou logo antes de dormir.

## 3. INDICAÇÕES
- **Quando utilizar:** Sensação de cansaço injustificado, "corpo pesado", dificuldade de engajamento antes do início de uma atividade.
- **Quando evitar:** Cenários de superestimulação, ansiedade de performance declarada ou períodos designados para recuperação (NSDR).
- **Pré-requisitos:** Nenhum, embora seja recomendado estar de pé ou em posição de prontidão.
- **Contraindicações:** Hipertensão grave, cardiopatias, gestantes, pessoas com histórico de síncope (desmaios), epilepsia, tonturas recorrentes ou condições médicas em que a hiperventilação seja desaconselhada.
- **Observações importantes:** O foco respiratório deve ser na inspiração forte e rítmica, forçando o aumento da atividade cardiovascular.

## 4. FUNDAMENTAÇÃO
- **Base científica e metodológica:** Padrões respiratórios de ativação. Aumento temporário da ativação fisiológica e relação direta entre a frequência respiratória, o estado de alerta e o sistema nervoso autônomo.
- **Nível de evidência (A a E):** A técnica respiratória possui evidências relevantes para alterações fisiológicas agudas (A). A estrutura completa da Ativação O.N.D.A. é uma construção metodológica própria baseada nessas evidências.
- **Limitações conhecidas:** Pode causar leve tontura inofensiva se executado por tempo excessivo (daí a limitação de 2-4 minutos).
- **Hipóteses metodológicas:** Focar na inalação vigorosa desperta o sistema autônomo de maneira equivalente a um estímulo de sobressalto controlado, induzindo o estado de alerta.
- **Referências bibliográficas:** Efeitos autonômicos do ritmo inspiratório forçado; Histórico de práticas de hiperventilação controlada (ex: Tummo, Wim Hof, como referências de origem).

## 5. EXPERIÊNCIA DO ATLETA
- **Início:** O aplicativo convoca o atleta a se colocar em pé e adotar uma postura de base sólida.
- **Condução:** Uma cadência rítmica de batidas em bpm acelerado (ou indicativo visual rápido) orienta inalações vigorosas (foco no nariz).
- **Encerramento:** Estabilização respiratória seguida de uma exalação poderosa e orientação de prontidão.
- **Registro:** O sistema grava a duração da sessão e o cumprimento da atividade.
- **Feedback:** Pergunta pós-ação: "Como você está agora?" Opções: (Ainda lento / Mais desperto / Pronto para iniciar).

## 6. ESTRUTURA INTERNA (O CONTEÚDO)
- **Check-in inicial:** Uma única tela confirmando o "Estado Atual: Letargia". Botão: "Começar Ativação".
- **Preparação:** Orientação para ficar em pé, peito aberto, ombros tracionados levemente para trás.
- **Aterramento:** Contato rápido dos pés no chão, percepção do ambiente em volta (foco externo amplo).
- **Respiração:** Sequência curta de respiração vigorosa conduzida pelo ritmo da Ativação, respeitando o conforto e a resposta do atleta. (A ênfase é *puxar* o ar com força).
- **Direcionamento da atenção:** Atenção direcionada à musculatura do peito e oxigenação. Foco estreito em um ponto à frente (aumento da acuidade visual simpática).
- **Intervenção principal:** A saturação de oxigênio somada ao ritmo acelerado (podendo incluir contrações musculares isométricas nos membros).
- **Integração:** Neutralidade e observação do estado de alerta provocado, sentindo o aumento da circulação. (A retenção de ar pode ser utilizada como recurso opcional nesta fase, dependendo da evolução do atleta).
- **Encerramento:** Soltura do ar com uma vocalização firme (suspiro forte ou "shhh"), estabilização da respiração e movimento corporal livre (pequenos pulos ou sacudidas).
- **Registro da experiência:** Gravação do tempo da sessão e envio da telemetria.

## 7. COMPONENTES UTILIZADOS (OPCIONAIS/OBRIGATÓRIOS)
- [x] Áudio Guiado (batidas aceleradas)
- [x] Silêncio / Timer
- [x] Orientações Escritas (Microações)
- [ ] Visualizações Guiadas
- [x] Auto-observação
- [x] Perguntas guiadas
- [ ] Outros: ___________

## 8. DADOS REGISTRADOS (PAYLOAD DO SISTEMA)
- **Ao iniciar:** `timestamp_start`, `id_activation` (ACT-0002).
- **Ao concluir:** `timestamp_end`, `duration`, `status`.
- **Transição e Estados:** `initial_state`, `final_state`, `recommended_transition`, `completed_transition`.
- **Feedback:** `user_feedback` (string: "Ainda lento", "Mais desperto", "Pronto para iniciar").

## 9. HISTÓRICO DE VERSIONAMENTO
- **v1.0.0:** Criação inicial e rascunho da estrutura metodológica para Rota B. Ajustes de precisão, remoção da retenção de ar obrigatória, ampliação de contraindicações e UX de feedback adicionados. Status alterado para Aprovada.
