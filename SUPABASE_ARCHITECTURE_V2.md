# Projeto O.N.D.A. - Arquitetura de Dados v2.0 (Supabase)

## 1. Diagrama ER (Mermaid)

```mermaid
erDiagram
    PROFILES ||--o{ PROFILES : primary_coach_id
    PROFILES ||--o{ SESSIONS : athlete_id
    PROFILES ||--o{ SESSIONS : coach_id
    PROFILES ||--o| DIAGNOSTICS : athlete_id
    PROFILES ||--o{ JOURNALS : athlete_id
    
    STATE_DEFINITIONS ||--o{ SESSIONS : "initial_state_id"
    STATE_DEFINITIONS ||--o{ SESSIONS : "final_state_id"
    STATE_DEFINITIONS ||--o{ DIAGNOSTICS : "current_state_id"
    
    TRANSITION_DEFINITIONS ||--o{ SESSIONS : "recommended_transition_id"
    
    ACTIVATION_DEFINITIONS ||--o{ SESSIONS : "recommended_activation_id"
    ACTIVATION_DEFINITIONS ||--o{ SESSIONS : "activation_executed_id"

    PROFILES {
        uuid id PK
        string full_name
        string email
        string avatar_url
        user_role role "ENUM: 'athlete', 'coach', 'admin'"
        uuid primary_coach_id FK "Auto-relacionamento"
        timestamp created_at
        timestamp updated_at
    }

    STATE_DEFINITIONS {
        uuid id PK
        string code
        string name
        string category
        string description
        boolean active
    }

    TRANSITION_DEFINITIONS {
        uuid id PK
        string code
        string name
        string description
        boolean active
    }

    ACTIVATION_DEFINITIONS {
        uuid id PK
        string code
        string name
        string route
        string category
        string description
        integer estimated_duration
        string version
        activation_status status "ENUM: 'active', 'archived'"
        timestamp created_at
    }

    SESSIONS {
        uuid id PK
        uuid athlete_id FK
        uuid coach_id FK
        integer session_number
        timestamp started_at
        timestamp ended_at
        integer duration
        session_status status "ENUM: 'in_progress', 'completed', 'aborted'"
        string trigger_source
        string context
        string completion_reason
        uuid initial_state_id FK
        uuid final_state_id FK
        uuid recommended_transition_id FK
        uuid recommended_activation_id FK
        uuid activation_executed_id FK
        string methodology_version
        string coach_version
        string app_version
        string activation_version
        string feedback_state
        text feedback_notes
        timestamp created_at
        timestamp updated_at
    }

    DIAGNOSTICS {
        uuid athlete_id PK "FK to PROFILES"
        uuid current_state_id FK
        numeric readiness_score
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
```

## 2. Dicionário Completo de Dados

### Tabela: `profiles`
Entidade central de usuários, gerenciando identidades e papéis (Role-Based Access Control).
- `id` (UUID, Obrigatório, PK): Identificador vinculado ao auth.users do Supabase.
- `full_name` (Text, Obrigatório): Nome completo do usuário.
- `email` (Text, Obrigatório, Único): Email de cadastro.
- `avatar_url` (Text, Opcional): Foto de perfil.
- `role` (user_role, Obrigatório): Papel no sistema (`athlete`, `coach`, `admin`). Default: `athlete`.
- `primary_coach_id` (UUID, Opcional, FK): Referência ao treinador responsável por este atleta.
- `created_at` (Timestamptz, Obrigatório): Data de criação.
- `updated_at` (Timestamptz, Obrigatório): Data de última atualização.

### Tabela: `state_definitions`
Biblioteca de estados psicológicos/fisiológicos catalogados (ex: Hipervigilância, Letargia).
- `id` (UUID, Obrigatório, PK): ID único.
- `code` (Text, Obrigatório, Único): Identificador do código (ex: `HIPERVIGILANCIA`).
- `name` (Text, Obrigatório): Nome de exibição amigável para UI.
- `category` (Text, Obrigatório): Categoria do estado.
- `description` (Text, Opcional): Descrição detalhada.
- `active` (Boolean, Obrigatório): Se o estado está ativo para uso no momento. Default: `true`.

### Tabela: `transition_definitions`
Catálogo de transições metodológicas (ex: Hipervigilância → RESET).
- `id` (UUID, Obrigatório, PK): ID único.
- `code` (Text, Obrigatório, Único): Identificador (ex: `HIPER_TO_RESET`).
- `name` (Text, Obrigatório): Nome da transição.
- `description` (Text, Opcional): Justificativa base da transição.
- `active` (Boolean, Obrigatório): Se está ativa. Default: `true`.

### Tabela: `activation_definitions`
Biblioteca oficial de Ativações O.N.D.A.
- `id` (UUID, Obrigatório, PK): ID único.
- `code` (Text, Obrigatório, Único): Identificador de código (ex: `RESET`).
- `name` (Text, Obrigatório): Nome de exibição.
- `route` (Text, Opcional): Rota frontend para navegação.
- `category` (Text, Obrigatório): Grupo metodológico (ex: `Regulação Parassimpática`).
- `description` (Text, Opcional): Explicação breve.
- `estimated_duration` (Integer, Obrigatório): Duração em segundos.
- `version` (Text, Obrigatório): Versão da ativação.
- `status` (activation_status, Obrigatório): `active` ou `archived`.
- `created_at` (Timestamptz, Obrigatório): Data de criação.

### Tabela: `sessions`
Jornada completa de uma sessão do atleta (Diagnóstico → Coach → Execução → Feedback).
- `id` (UUID, Obrigatório, PK): ID único.
- `athlete_id` (UUID, Obrigatório, FK): Atleta que executou a sessão.
- `coach_id` (UUID, Opcional, FK): Treinador vinculado no momento da execução.
- `session_number` (Integer, Opcional): Número sequencial da sessão para este atleta.
- `started_at` (Timestamptz, Obrigatório): Carimbo de início.
- `ended_at` (Timestamptz, Opcional): Carimbo de término.
- `duration` (Integer, Opcional): Tempo efetivo em segundos.
- `status` (session_status, Obrigatório): `in_progress`, `completed`, `aborted`.
- `trigger_source` (Text, Opcional): O que iniciou a sessão (ex: Coach, Manual, Wearable, etc).
- `context` (Text, Opcional): Contexto da sessão (ex: Treino, Competição, Pré-prova).
- `completion_reason` (Text, Opcional): Motivo caso interrompida.
- `initial_state_id` (UUID, Obrigatório, FK): Referência ao estado mapeado no check-in.
- `final_state_id` (UUID, Opcional, FK): Referência ao estado mapeado no checkout.
- `recommended_transition_id` (UUID, Opcional, FK): Referência à transição do motor Coach.
- `recommended_activation_id` (UUID, Obrigatório, FK): Referência da ativação sugerida.
- `activation_executed_id` (UUID, Opcional, FK): Referência da ativação real escolhida pelo atleta.
- `methodology_version` (Text, Obrigatório): Versão da lógica O.N.D.A. utilizada.
- `coach_version` (Text, Opcional): Versão do motor do Coach.
- `app_version` (Text, Opcional): Versão do App/Frontend.
- `activation_version` (Text, Opcional): Versão da ativação utilizada.
- `feedback_state` (Text, Opcional): Estado percebido pós-sessão de forma curta.
- `feedback_notes` (Text, Opcional): Comentário qualitativo pós-sessão longo.
- `created_at` / `updated_at` (Timestamptz, Obrigatório): Controle de auditoria.

### Tabela: `diagnostics`
Fotografia exata do estado e prontidão instantânea (não mantém histórico).
- `athlete_id` (UUID, Obrigatório, PK e FK): ID do atleta.
- `current_state_id` (UUID, Opcional, FK): Referência ao último estado relatado ou inferido.
- `readiness_score` (Numeric, Obrigatório): Pontuação agregada (0-100). Validado por CHECK.
- `updated_at` (Timestamptz, Obrigatório): Data de atualização do snapshot.

### Tabela: `journals`
O Diário de bordo contínuo, focado no longo prazo e desacoplado de sessões pontuais.
- `id` (UUID, Obrigatório, PK).
- `athlete_id` (UUID, Obrigatório, FK).
- `reference_date` (Date, Obrigatório): Dia a qual o registro pertence.
- `energia` ... `recuperacao` (Integer, 1-10): Escalas de mensuração diária (restritas via `CHECK`).
- `como_estou_hoje` (Text, Opcional): Relato em texto livre.
- `created_at` / `updated_at` (Timestamptz, Obrigatório).

## 3. Justificativa Estrutural
- **Não criação de `coach_recommendations`**: A recomendação (transição, ativação sugerida) pertence umbilicalmente à *Sessão*. O Coach não gera conselhos soltos, ele orienta a execução aliada ao Check-in. Centralizar isso na tabela `sessions` mantém as consultas precisas (garantindo atomicidade) e atende todo o histórico para os Analytics.
- **Remoção de `mentors`**: Um mentor agora é formalmente tratado como um usuário de elite com a Role `coach`. Menos junções (JOINs) implicam em performance superior e arquitetura unificada de RBAC.
- **Snapshot `diagnostics`**: Evita estourar o banco com diários repetitivos (estes ficam no `journals`) e foca puramente no tracking das `sessions` para histórico cronológico das Ativações.

## 4. Resumo Final
- **Tabelas criadas**: 7 (`profiles`, `state_definitions`, `transition_definitions`, `activation_definitions`, `sessions`, `diagnostics`, `journals`).
- **Foreign Keys**: 11
- **Índices otimizados**: Foco total em chaves estrangeiras e recortes temporais.
- **Políticas RLS**: Acesso isolado de leitura/escrita para atletas e visualização para treinadores/admins.
- **Extensões e Enumerações Nativas**: Elimina inconsistências de texto-livre por meio dos `ENUM`s de sistema do Postgres e tabelas de catálogo.
