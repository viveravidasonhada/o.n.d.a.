# INVENTÁRIO DE MÓDULOS O.N.D.A.

## 1. OBJETIVO
Mapear e alinhar todos os módulos do ecossistema O.N.D.A. à metodologia central de 5 etapas (Estado Atual → Transição → Ativação → Resultado → Aprendizado).

## 2. ESCOPO
Este documento detalha o propósito, as entradas/saídas e o papel de cada um dos 12 módulos oficiais do sistema.

## 3. VERSÃO E HISTÓRICO
- **Versão:** 1.0.0
- **Histórico de Alterações:**
  - 1.0.0: Reorganização de todos os módulos na estrutura metodológica base.

## 4. REFERÊNCIAS UTILIZADAS
- `Metodo_ONDA.md`

---

## 1. Dashboard (Painel Geral)
- **Propósito**: Apresentar o resumo do estado atual do atleta e ser o ponto de partida visual da jornada. Mostrar recomendações geradas e alertas importantes.
- **Momento da Jornada**: Ocorre sempre no início ou após o fechamento de um ciclo, fornecendo a visão geral.
- **Entrada de Dados**: Recebe o Estado Atual computado, recomendações do Coach O.N.D.A. e histórico do perfil.
- **Processamento**: Consolida métricas em cards, gráficos e chamadas à ação (call-to-actions).
- **Saída de Dados**: Direciona o atleta para os próximos módulos (Diagnóstico, Ativação, Diário).
- **Integração**: Recebe informações de quase todos os módulos (Perfil, Diagnóstico, Ativação, Resultado).
- **Contribuição Metodológica**: Reflete visualmente a jornada do atleta e seu **Estado Atual** e apresenta as recomendações baseadas no **Aprendizado**.

## 2. Perfil do Atleta
- **Propósito**: Manter informações permanentes e de base para personalizar as recomendações e servir como base para toda a IA.
- **Momento da Jornada**: Cadastral e de referência constante ao longo do tempo.
- **Entrada de Dados**: Dados do usuário (físicos, preferências, metas, esportes).
- **Processamento**: Armazena as constantes e preferências do usuário.
- **Saída de Dados**: Identificação do contexto basal do atleta.
- **Integração**: Alimenta o Coach O.N.D.A. e o Diagnóstico.
- **Contribuição Metodológica**: Crucial para o **Aprendizado** e para contextualizar adequadamente o **Estado Atual**.

## 3. Diagnóstico O.N.D.A.
- **Propósito**: Identificar o Estado Atual e registrar as condições físicas, mentais e emocionais no momento da verificação.
- **Momento da Jornada**: É a etapa de entrada da rotina, antes de qualquer treino ou competição.
- **Entrada de Dados**: Sliders e formulários respondidos pelo atleta informando sensação de fadiga, ansiedade, humor e qualidade do sono.
- **Processamento**: Calcula a pontuação e identifica os eixos críticos de atuação.
- **Saída de Dados**: O Estado Atual classificado e os inputs para análise.
- **Integração**: Envia os resultados imediatamente ao Coach O.N.D.A. e para o Dashboard.
- **Contribuição Metodológica**: Define exclusivamente o **Estado Atual**.

## 4. Diário de Bordo (Diário Emocional)
- **Propósito**: Registrar a evolução diária e observações pessoais em texto livre ou avaliações qualitativas. Complementar o histórico longitudinal.
- **Momento da Jornada**: Opcional ou ao final do dia/rotina, para reflexão.
- **Entrada de Dados**: Relatos em formato de texto, emoções sentidas.
- **Processamento**: Registro histórico qualitativo.
- **Saída de Dados**: Insights de emoções frequentes e fatores de estresse.
- **Integração**: Alimenta o Perfil do Atleta e o Coach O.N.D.A. para fornecer contexto qualitativo.
- **Contribuição Metodológica**: Auxilia o **Aprendizado** (histórico de eventos) e a detecção longitudinal de padrões do **Estado Atual**.

## 5. Ativações (Neuro-Protocolos)
- **Propósito**: Executar a intervenção recomendada pelo sistema.
- **Momento da Jornada**: Logo após o Diagnóstico ou a recomendação do Coach, e antes da sessão de treino/competição.
- **Entrada de Dados**: Seleção do protocolo via IA ou escolha direta do atleta.
- **Processamento**: Executa áudios, cronômetros, guias de respiração ou foco atencional (NSDR, Wim Hof, Suspiro Fisiológico, etc). Registra a duração e a conclusão do uso.
- **Saída de Dados**: Confirmação da aplicação da intervenção.
- **Integração**: Recebe o direcionamento do Coach O.N.D.A. (transição) e envia o status (concluído) para o Dashboard.
- **Contribuição Metodológica**: Representa diretamente a **Transição** através da prática da **Ativação**.

## 6. Calendário & Competições (Calendário & CS)
- **Propósito**: Contextualizar toda a tomada de decisão do sistema, informando o momento esportivo do atleta (semana de polimento, pré-jogo, off-season).
- **Momento da Jornada**: Acessado para planejamento e planejamento semanal/mensal.
- **Entrada de Dados**: Datas de competições, blocos de treino.
- **Processamento**: Define a fase do macrociclo de treinamento.
- **Saída de Dados**: A urgência ou prioridade para recuperação ou ativação de alto nível.
- **Integração**: Envia o fator de "Contexto Temporal e de Demanda" para o Coach O.N.D.A. e o Diagnóstico.
- **Contribuição Metodológica**: Modula as definições de **Estado Atual** esperado e direciona qual deve ser a **Transição** ideal de acordo com a proximidade de um jogo importante.

## 7. Fechamento da Performance (Relatório pós-bateria)
- **Propósito**: Registrar o resultado obtido, comparar o Estado Inicial e o Estado Final e registrar os aprendizados da sessão ou competição.
- **Momento da Jornada**: Imediatamente após a conclusão do treino ou jogo.
- **Entrada de Dados**: Percepção de esforço, desempenho obtido, grau de atingimento de metas.
- **Processamento**: Correlaciona as métricas prévias (Diagnóstico e Ativação executada) com a sensação final reportada pelo atleta.
- **Saída de Dados**: Registros do resultado final do ciclo de intervenção.
- **Integração**: Envia os dados de feedback final para o Coach O.N.D.A. e o Dashboard.
- **Contribuição Metodológica**: Representa diretamente a fase de **Resultado**.

## 8. Biblioteca O.N.D.A. (Central ONDA)
- **Propósito**: Disponibilizar materiais educativos e conteúdos complementares baseados na literatura científica.
- **Momento da Jornada**: Acesso livre e passivo durante tempos ociosos.
- **Entrada de Dados**: Consulta passiva de textos/vídeos.
- **Processamento**: Visualização de recursos.
- **Saída de Dados**: Aumento da consciência metodológica do usuário.
- **Integração**: Não interfere diretamente na tomada de decisão de outros módulos.
- **Contribuição Metodológica**: Apoio transversal de **Aprendizado** metodológico e educacional, mas fora do fluxo crítico autônomo.

## 9. Coach O.N.D.A. (Assistente AI)
- **Propósito**: Interpretar as informações disponíveis, determinar a Transição mais adequada, selecionar a Ativação correspondente e aprender continuamente com o histórico do atleta.
- **Momento da Jornada**: Interação ativa após o Diagnóstico e antes da Ativação, além de feedback pós-Resultado.
- **Entrada de Dados**: Diagnóstico (Estado Atual), Diário, Calendário e Histórico (Perfil/Aprendizados passados).
- **Processamento**: O motor da IA faz o roteamento estratégico ("Onde está", "Para onde vai", "O que fazer").
- **Saída de Dados**: A **Transição Recomendada** acompanhada da indicação de **Ativação**.
- **Integração**: Recebe dados de quase todos os módulos de entrada e dispara as Ativações.
- **Contribuição Metodológica**: Representa o núcleo motor que avalia o **Estado Atual**, calcula a **Transição**, e extrai o **Aprendizado** pós-Resultado para aprimorar futuros ciclos.

## 10. Painel do Mentor (Visão do Mentor)
- **Propósito**: Apresentar uma visão consolidada de todos os atletas aos treinadores, identificar alertas de fadiga ou estresse, acompanhar a evolução e enviar recomendações.
- **Momento da Jornada**: Paralelo à jornada do atleta, do ponto de vista do gestor da equipe.
- **Entrada de Dados**: O consolidado de resultados, diagnósticos e ativações de múltiplos atletas da equipe.
- **Processamento**: Visualizações hierárquicas, detecção de exceções e indicadores de time.
- **Saída de Dados**: Intervenções e avisos para os atletas específicos.
- **Integração**: Lê dados dos Dashboards dos Atletas.
- **Contribuição Metodológica**: Reflete e acompanha os estágios de **Estado Atual** e **Resultado** coletivos, auxiliando o corpo técnico a guiar intervenções.

## 11. Painel Administrativo (Diretoria Executiva)
- **Propósito**: Gerenciar usuários, gerenciar permissões e indicadores de adoção da plataforma.
- **Momento da Jornada**: Bastidores operacionais.
- **Entrada de Dados**: Cadastros, logs de acesso.
- **Processamento**: Geração de contas, relatórios de uso.
- **Saída de Dados**: Acessos e relatórios.
- **Integração**: Base do sistema de identidade.
- **Contribuição Metodológica**: Manutenção da base infraestrutural.

## 12. Arquitetura & Documentação (Arquitetura & Pitch)
- **Propósito**: Documentar continuamente toda a metodologia, registrar versões, evoluções e amparo científico do projeto.
- **Momento da Jornada**: Ocorre em nível de desenvolvimento, abstraído do atleta e mentor.
- **Entrada de Dados**: Diretrizes científicas, atualizações do fluxo metodológico.
- **Processamento**: Compilação de normas (como esta).
- **Saída de Dados**: Manuais e regras de produto.
- **Integração**: Descreve e impõe regras a todos os demais módulos.
- **Contribuição Metodológica**: É a pedra fundamental que define as regras do **Estado Atual → Transição → Ativação → Resultado → Aprendizado**.
