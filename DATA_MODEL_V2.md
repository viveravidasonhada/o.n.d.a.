# Modelo de Dados v2.0 - Projeto O.N.D.A.

Este documento estabelece a referência oficial para a arquitetura de dados do sistema, alinhando a estrutura tecnológica com a metodologia validada do O.N.D.A.

## Diagrama de Entidade-Relacionamento (ERD)

```mermaid
erDiagram
    PROFILES ||--o{ PROFILES : primary_coach_id
    PROFILES ||--o{ SESSIONS : athlete_id
    PROFILES ||--o{ SESSIONS : coach_id
    PROFILES ||--o| DIAGNOSTICS : athlete_id
    PROFILES ||--o{ JOURNALS : athlete_id
    PROFILES ||--o{ EVENTS : athlete_id
    
    ACTIVATION_DEFINITIONS ||--o{ SESSIONS : recommended_activation_id
    ACTIVATION_DEFINITIONS ||--o{ SESSIONS : activation_executed_id

    PROFILES {
        uuid id PK
        string email
        string role "ENUM: 'athlete', 'coach', 'admin'"
        string nome
        uuid primary_coach_id FK "Auto-relacionamento"
        timestamp created_at
        timestamp updated_at
    }

    ACTIVATION_DEFINITIONS {
        uuid id PK
        string code
        string name
        string category
        integer duration_seconds
        string status "ENUM: 'active', 'archived'"
        string methodology_version
        timestamp created_at
        timestamp updated_at
    }

    SESSIONS {
        uuid id PK
        uuid athlete_id FK
        uuid coach_id FK
        timestamp started_at
        timestamp ended_at
        string initial_state
        string final_state
        string recommended_transition
        uuid recommended_activation_id FK
        uuid activation_executed_id FK
        string status "ENUM: 'completed', 'aborted', 'in_progress'"
        string completion_reason
        text feedback
        string methodology_version
        string app_version
        timestamp created_at
        timestamp updated_at
    }

    JOURNALS {
        uuid id PK
        uuid athlete_id FK
        date reference_date
        integer energia
        integer confianca
        integer clareza
        integer presenca
        integer motivacao
        integer ansiedade
        integer recuperacao
        text como_estou_hoje
        timestamp created_at
        timestamp updated_at
    }

    DIAGNOSTICS {
        uuid id PK
        uuid athlete_id FK
        numeric flow
        numeric presenca
        numeric recuperacao
        numeric autoconfianca
        numeric pressao
        timestamp updated_at
    }
    
    EVENTS {
        uuid id PK
        uuid athlete_id FK
        string titulo
        date data_inicio
        string localizacao
        string tipo
        string status
        timestamp created_at
    }
```

## Dicionário de Dados

### 1. `profiles`
Tabela centralizada de identidade e acesso para todos os atores do sistema.
- **id**: Identificador único (UUID, ligado ao Supabase Auth).
- **email**: E-mail do usuário.
- **role**: Papel do usuário (`athlete`, `coach`, `admin`).
- **nome**: Nome completo.
- **primary_coach_id**: Referência ao perfil do treinador principal do atleta. Substitui o antigo `mentor_id`, permitindo maior flexibilidade sem quebrar o modelo.

### 2. `activation_definitions`
Tabela de metadados das Ativações O.N.D.A.
- **id**: UUID da ativação.
- **code**: Código único da ativação (ex: `RESET`, `FLOW`).
- **name**: Nome de exibição.
- **category**: Categoria da ativação (ex: `Regulação Parassimpática`).
- **duration_seconds**: Duração base estimada.
- **status**: Define se a ativação está em uso.
- **methodology_version**: Controle de versão da metodologia associada a este formato de ativação (ex: `v1.0`).

### 3. `sessions`
Unidade central da jornada do atleta, registrando a intervenção de ponta a ponta. Substitui gradualmente `protocols_usage`.
- **id**: UUID da sessão.
- **athlete_id**: Atleta realizando a sessão.
- **coach_id**: Treinador responsável (capturado de `primary_coach_id` no momento da sessão).
- **started_at** / **ended_at**: Carimbos de tempo precisos.
- **initial_state**: Estado coletado no check-in.
- **final_state**: Estado coletado no feedback final.
- **recommended_transition**: A justificativa e fluxo recomendados pelo Coach O.N.D.A.
- **recommended_activation_id**: A ativação sugerida.
- **activation_executed_id**: A ativação efetivamente realizada pelo atleta.
- **status**: Resultado da sessão (`completed`, `aborted`, etc.).
- **completion_reason**: Motivo caso tenha sido abortada.
- **feedback**: Comentários abertos.
- **methodology_version** / **app_version**: Rastros científicos para comparação de safras de resultados.

### 4. `journals`
O diário de bordo do atleta (Check-in emocional de longo prazo, independente da sessão tática).
- **athlete_id**: Atleta que preencheu.
- **reference_date**: Data de referência do dia (sem hora, apenas data lógica).
- **Métricas (1 a 10)**: energia, confianca, clareza, presenca, motivacao, ansiedade, recuperacao.
- **como_estou_hoje**: Relato subjetivo.

### 5. `diagnostics`
Fotografia exata do momento neural do atleta (Snapshot). Não acumula histórico, serve como bússola de leitura instantânea. O histórico é reconstruído via `sessions`.
- **athlete_id**: Atleta dono do snapshot.
- **Métricas**: flow, presenca, recuperacao, autoconfianca, pressao.
- **updated_at**: Última vez que a fotografia foi atualizada no sistema.

### 6. Políticas RLS (Security) Estratégicas
- **Athlete**: Acesso total (Read/Write) apenas às suas próprias tuplas em `sessions`, `journals`, `diagnostics`. Acesso leitura (Read-Only) ao seu perfil e ao perfil do seu `primary_coach_id`. Acesso leitura livre às `activation_definitions` com status `active`.
- **Coach**: Acesso leitura (Read-Only) aos registros dos atletas vinculados via `primary_coach_id`. Acesso total ao seu próprio perfil.
- **Admin**: Acesso total a todas as tabelas, podendo arquivar `activation_definitions` e associar perfis.

## Estratégia de Migração (Matriz de Impacto)

| Etapa | Operação | Impacto no Sistema Atual | Risco | Rollback |
|---|---|---|---|---|
| **1** | Adicionar `primary_coach_id` e `role` em `profiles`. Migrar dados de `mentors`. | Autenticação, Perfis. | Baixo | Reverter apontamentos |
| **2** | Criar nova tabela `sessions` e `activation_definitions`. | Nenhum (Criação de novos assets). | Nulo | Drop tables |
| **3** | Ajustar API (server.ts) e App.tsx para dupla-escrita (`protocols_usage` e `sessions`). | Relatórios, Dashboard. | Médio | Desativar flag de dupla-escrita |
| **4** | Validar consistência. Migrar histórico passado (se viável). | Analytics. | Baixo | - |
| **5** | Remover escrita em `protocols_usage`. Depreciar tabela `mentors`. | Refatoração profunda. | Alto | Restaurar backup do esquema |
