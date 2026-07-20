# NOME DA ATIVAÇÃO: RESET

## 1. IDENTIFICAÇÃO
- **Nome:** Protocolo RESET
- **Código Interno:** ACT-0001
- **Versão:** 1.0.0
- **Objetivo Geral:** Facilitar a transição do estado de Hipervigilância para o estado de Prontidão Competitiva por meio de uma intervenção respiratória breve.
- **Tempo Estimado:** 3 a 5 minutos
- **Categoria:** Respiração / Foco
- **Contexto de Utilização:** Imediatamente antes de entrar em ação (pré-treino, pré-competição) ou durante pausas estratégicas.
- **Público-alvo:** Todos os atletas.
- **Autor(es):** Equipe O.N.D.A.
- **Data de Criação:** 2026-07-19
- **Data da Última Revisão:** 2026-07-19
- **Status:** Aprovada
- **Versão Metodológica Base:** 1.0.0

## 2. POSICIONAMENTO METODOLÓGICO
- **Estado Atual atendido:** Hipervigilância (Nervoso, Acelerado, Sobrecarga).
- **Transição apoiada:** Hipervigilância → Prontidão Competitiva (Rota A: O Freio).
- **Objetivo da transição:** Reduzir a atividade do sistema nervoso simpático e a frequência cardíaca elevada, mantendo o nível de alerta necessário para a performance, sem induzir sonolência.
- **Contextos recomendados:** Vestiário, áreas de aquecimento, túnel de acesso.
- **Contextos não recomendados:** Momentos de letargia ou desânimo, onde a ativação simpática precisa ser estimulada.

## 3. INDICAÇÕES
- **Quando utilizar:** Quando o atleta relatar ansiedade excessiva, coração acelerado, pensamentos em turbilhão ou percepção de sobrecarga.
- **Quando evitar:** Quando o atleta já estiver excessivamente relaxado ou apático.
- **Pré-requisitos:** Espaço onde o atleta possa sentar ou ficar em pé com certa estabilidade.
- **Contraindicações:** Utilizar com cautela em pessoas com desconforto respiratório agudo, hiperventilação persistente ou conforme orientação médica quando houver condições respiratórias relevantes.
- **Observações importantes:** O foco da respiração deve ser na exalação prolongada, que é o mecanismo fisiológico de desaceleração.

## 4. FUNDAMENTAÇÃO
- **Base científica e metodológica:** Suspiro fisiológico (physiological sigh) estudado pelo laboratório de neurobiologia de Huberman, que utiliza uma dupla inalação seguida de exalação prolongada para reabrir os alvéolos pulmonares e promover o rápido retorno à homeostase parassimpática.
- **Nível de evidência (A a E):** Respiração (suspiro fisiológico): evidência forte (A). Estrutura completa da Ativação O.N.D.A.: hipótese metodológica baseada em evidências existentes.
- **Limitações conhecidas:** Se o ambiente for extremamente ruidoso, a concentração pode ser prejudicada.
- **Hipóteses metodológicas:** Aumentar o tempo expiratório e induzir o suspiro duplo diminui rapidamente a percepção subjetiva de ansiedade.
- **Referências bibliográficas:** Huberman Lab (Physiological Sigh Mechanism); Estudos sobre variabilidade da frequência cardíaca e tônus vagal.

## 5. EXPERIÊNCIA DO ATLETA
- **Início:** Interface limpa no app solicitando que o atleta pare o que está fazendo, estabilize a postura e prepare-se.
- **Condução:** O sistema guiará a cadência respiratória por meio de áudio e/ou pulso visual na tela, focando em inalações curtas duplas e exalações lentas e sonoras.
- **Encerramento:** Retorno progressivo da respiração ao ritmo normal, instrução de abertura visual ampla para restabelecer a presença.
- **Registro:** O sistema gravará automaticamente a conclusão da Ativação após o timer.
- **Feedback:** Pergunta pós-ação: "Como você está agora?" Opções: (Ainda acelerado / Mais estável / Pronto para competir).

## 6. ESTRUTURA INTERNA (O CONTEÚDO)
- **Check-in inicial:** Uma única tela confirmando o "Estado Atual: Hipervigilância". Botão: "Começar Ativação".
- **Preparação:** Instrução para soltar a musculatura dos ombros, afrouxar a mandíbula e firmar os pés no chão.
- **Aterramento:** Contato visual focado em um ponto fixo (horizonte ou objeto na altura dos olhos) ou fechamento total dos olhos.
- **Respiração:** 5 a 10 ciclos de Suspiro Fisiológico Duplo (duas inalações rápidas pelo nariz até encher os pulmões, seguidas de uma exalação longa e controlada pela boca).
- **Direcionamento da atenção:** Foco sensorial exclusivo na mudança de temperatura do ar (frio ao entrar, quente ao sair).
- **Intervenção principal:** A repetição da cadência respiratória que atua mecanicamente no diafragma, induzindo a calma fisiológica.
- **Integração:** Retorno da atenção à percepção de estabilidade do centro de gravidade do corpo.
- **Encerramento:** "Respiração estável. Corpo disponível. Atenção no presente. Você está pronto."
- **Registro da experiência:** Gravação do tempo da sessão e envio da telemetria para o Dashboard.

## 7. COMPONENTES UTILIZADOS (OPCIONAIS/OBRIGATÓRIOS)
- [x] Áudio Guiado
- [x] Silêncio / Timer
- [x] Orientações Escritas (Microações)
- [ ] Visualizações Guiadas
- [x] Auto-observação
- [x] Perguntas guiadas (ao final)
- [ ] Outros: ___________

## 8. DADOS REGISTRADOS (PAYLOAD DO SISTEMA)
- **Ao iniciar:** `timestamp_start`, `id_activation` (ACT-0001).
- **Ao concluir:** `timestamp_end`, `duration`, `status` (completed, aborted).
- **Transição e Estados:** `initial_state`, `final_state`, `recommended_transition`, `completed_transition`.
- **Feedback:** `user_feedback` (string: "Ainda acelerado", "Mais estável", "Pronto para competir").

## 9. HISTÓRICO DE VERSIONAMENTO
- **v1.0.0:** Criação inicial e rascunho da estrutura metodológica para Rota A. Ajustes de precisão científica, UX de feedback e telemetria adicionados e status alterado para Aprovada.
