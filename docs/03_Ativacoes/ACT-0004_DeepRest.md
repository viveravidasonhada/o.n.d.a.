# NOME DA ATIVAÇÃO: DEEP REST (NSDR)

## 1. IDENTIFICAÇÃO
- **Nome:** Protocolo DEEP REST
- **Código Interno:** ACT-0004
- **Versão:** 1.0.0
- **Objetivo Geral:** Promover um estado profundo de recuperação parassimpática (descanso sem sono profundo) para restaurar energia física e clareza mental após períodos de alto esgotamento.
- **Tempo Estimado:** 10 a 20 minutos
- **Categoria:** Relaxamento / Auto-observação
- **Contexto de Utilização:** Pós-treino intenso, intervalos longos entre baterias (várias horas) ou finais de dia de competição.
- **Público-alvo:** Todos os atletas em fase de recuperação.
- **Autor(es):** Equipe O.N.D.A.
- **Data de Criação:** 2026-07-19
- **Data da Última Revisão:** 2026-07-19
- **Status:** Em Revisão
- **Versão Metodológica Base:** 1.0.0

## 2. POSICIONAMENTO METODOLÓGICO
- **Estado Atual atendido:** Fadiga Decisória / Esgotamento Pós-Ação.
- **Transição apoiada:** Fadiga Decisória → Recuperação Parassimpática / Deep Rest (Rota D: O Recarregamento Total).
- **Objetivo da transição:** Reduzir drasticamente o estado de alerta (ondas cerebrais de Beta para Alpha/Theta), facilitando os processos fisiológicos de recuperação muscular e neural sem entrar na inércia do sono profundo prolongado.
- **Contextos recomendados:** Quartos de hotel, áreas de repouso isoladas, pós-evento imediato.
- **Contextos não recomendados:** Intervalos muito curtos (menos de 20 min para a próxima ação) ou quando o atleta precisar estar hiper-alerta logo em seguida.

## 3. INDICAÇÕES
- **Quando utilizar:** Esgotamento mental, fadiga física, dificuldade de desligar após um evento de alta tensão, insônia pré-competitiva.
- **Quando evitar:** Imediatamente antes de competições ou treinos.
- **Pré-requisitos:** Ambiente silencioso, possibilidade de deitar-se confortavelmente, ausência de distrações luminosas.
- **Contraindicações:** Nenhuma.
- **Observações importantes:** Baseia-se no NSDR (Non-Sleep Deep Rest). O objetivo é o relaxamento máximo mantendo uma fina linha de consciência (ou até mesmo dormir brevemente).

## 4. FUNDAMENTAÇÃO
- **Base científica e metodológica:** Non-Sleep Deep Rest (NSDR) e Yoga Nidra. Comprovado em sua capacidade de repor dopamina e reduzir os níveis de cortisol sistêmico de forma equivalente a horas de sono.
- **Nível de evidência (A a E):** A (Estudos clínicos confirmando modulação neuroquímica e ondas cerebrais).
- **Limitações conhecidas:** Requer conformidade com o ambiente (difícil em ginásios ruidosos sem bons fones de ouvido).
- **Hipóteses metodológicas:** Um escaneamento corporal profundo e guiado desacopla a percepção do esforço consciente e induz homeostase extrema.
- **Referências bibliográficas:** Huberman Lab (NSDR); Kamitsis & Francis (Yoga Nidra e stress); Estudos sobre relaxamento vagal profundo.

## 5. EXPERIÊNCIA DO ATLETA
- **Início:** O aplicativo solicitará que o atleta se deite, bloqueie a luz (máscara de olhos ou toalha) e utilize fones de ouvido.
- **Condução:** Áudio longo, lento e rítmico. Voz monótona e em tom baixo, guiando a atenção sucessivamente para diferentes partes do corpo (body scan) e orientações de soltura muscular.
- **Encerramento:** Retorno extremamente suave e gradual. Um aviso sonoro sutil sinalizará o fim, com orientações para não levantar abruptamente.
- **Registro:** O sistema gravará a conclusão do áudio/timer.
- **Feedback:** "Sentiu o recarregamento?" (Sim, muito / Parcialmente / Não consegui relaxar).

## 6. ESTRUTURA INTERNA (O CONTEÚDO)
- **Preparação:** Instrução para deitar-se em decúbito dorsal (de barriga para cima), braços ao lado do corpo, palmas para cima, olhos fechados.
- **Aterramento:** 3 a 4 respirações profundas, soltando todo o ar e o peso do corpo contra o solo a cada exalação.
- **Respiração:** Foco passa a ser passivo. "Apenas observe o corpo respirar por conta própria, sem interferir".
- **Direcionamento da atenção:** Atenção guiada micro-segmentada (Ex: polegar direito, indicador direito... descendo até os dedos dos pés).
- **Intervenção principal:** A paralisação motora combinada com a viagem atencional induz o cérebro ao estado Theta. Inibição de estímulos visuais e táteis externos.
- **Integração:** Sensação de gravidade extrema, como se o corpo estivesse afundando.
- **Encerramento:** Instrução para micro-movimentos periféricos (dedos das mãos e pés), respiração levemente mais profunda, abertura suave dos olhos.
- **Registro da experiência:** Gravação do tempo da sessão e envio da telemetria.

## 7. COMPONENTES UTILIZADOS (OPCIONAIS/OBRIGATÓRIOS)
- [x] Áudio Guiado (mandatório)
- [ ] Silêncio / Timer
- [ ] Orientações Escritas (Microações)
- [x] Visualizações Guiadas (Escaneamento Corporal)
- [x] Auto-observação
- [x] Perguntas guiadas
- [ ] Outros: Frequências Binaurais (Opcional, em background)

## 8. DADOS REGISTRADOS (PAYLOAD DO SISTEMA)
- **Ao iniciar:** `timestamp_start`, `id_activation` (ACT-0004), `current_state` (Fadiga).
- **Ao concluir:** `timestamp_end`, `duration`, `status`.
- **Feedback:** `user_feedback` (string: "Completo", "Parcial", "Nenhum").

## 9. HISTÓRICO DE VERSIONAMENTO
- **v1.0.0:** Criação inicial e rascunho da estrutura metodológica para Rota D.
