-- ====================================================================
-- SCRIPT DE BOOTSTRAP DE TABELAS - SISTEMA INTEGRADO O.N.D.A. OS
-- Copie estes comandos e execute no painel 'SQL Editor' do Supabase.
-- Dica: Este script é idempotente, ou seja, pode ser rodado várias vezes.
-- ====================================================================

-- ====================================================================
-- SEÇÃO A: SCRIPT DE MIGRAÇÃO (Ideal para quem já tem tabelas antigas)
-- ====================================================================

-- 1. Adicionar colunas de controle hierárquico à tabela profiles existente se não houver
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'atleta';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mentor_id TEXT DEFAULT NULL;

-- 2. Criar a nova tabela de mentores do ecossistema SaaS se não houver
CREATE TABLE IF NOT EXISTS public.mentors (
    id TEXT PRIMARY KEY, -- Suporta id em texto para sandbox ou UUIDs
    nome TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    especialidade TEXT DEFAULT 'Mentor O.N.D.A. Licenciado',
    telefone TEXT,
    regiao TEXT,
    atletas_maximos INTEGER DEFAULT 10,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativa RLS nos mentores (Desabilitado para permitir sincronização de dados transparente pelo Express)
ALTER TABLE public.mentors DISABLE ROW LEVEL SECURITY;

-- 3. Configurar RLS corretas e limpas para Mentores
DROP POLICY IF EXISTS "Qualquer usuário autenticado pode ler mentores" ON public.mentors;
CREATE POLICY "Qualquer usuário autenticado pode ler mentores"
    ON public.mentors FOR SELECT
    USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Diretores podem gerenciar mentores" ON public.mentors;
CREATE POLICY "Diretores podem gerenciar mentores"
    ON public.mentors FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );


-- ====================================================================
-- SEÇÃO B: SCRIPT COMPLETO E SEGURO (Com exclusão prévia de políticas repetidas)
-- ====================================================================

-- 1. TABELA DE PERFIL DE ELITE (profiles)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nome TEXT,
    email TEXT,
    role TEXT DEFAULT 'atleta', -- 'atleta', 'coach' ou 'admin'
    mentor_id TEXT DEFAULT NULL,
    modalidade TEXT DEFAULT 'Surf Pro (Challenger Series / CT Return Campaign)',
    ranking_atual TEXT,
    objetivo_principal TEXT,
    foto_url TEXT DEFAULT 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&q=80&w=400',
    historico_esportivo TEXT,
    patrocinadores JSONB DEFAULT '[]'::jsonb,
    equipe_tecnica JSONB DEFAULT '{}'::jsonb,
    historico_emocional TEXT,
    historico_lesoes JSONB DEFAULT '[]'::jsonb,
    linha_tempo_carreira JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- Reseta políticas existentes de 'profiles'
DROP POLICY IF EXISTS "Atletas podem visualizar seu próprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "Atletas podem atualizar seu próprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "Atletas podem inserir seu próprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "Mentores e Administradores podem visualizar perfis" ON public.profiles;

-- Criação segura das políticas de 'profiles'
CREATE POLICY "Atletas podem visualizar seu próprio perfil" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Atletas podem atualizar seu próprio perfil" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id);

CREATE POLICY "Atletas podem inserir seu próprio perfil" 
    ON public.profiles FOR INSERT 
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Mentores e Administradores podem visualizar perfis"
    ON public.profiles FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('coach', 'admin')
        )
    );


-- 2. TABELA DE SCORES NEUROEMOCIONAIS (diagnostics)
CREATE TABLE IF NOT EXISTS public.diagnostics (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    identidade NUMERIC DEFAULT 5,
    flow NUMERIC DEFAULT 5,
    presenca NUMERIC DEFAULT 5,
    pressao NUMERIC DEFAULT 5,
    recuperacao NUMERIC DEFAULT 5,
    autoconfianca NUMERIC DEFAULT 5,
    clareza NUMERIC DEFAULT 5,
    motivacao NUMERIC DEFAULT 5,
    ecologia NUMERIC DEFAULT 5,
    legado NUMERIC DEFAULT 5,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.diagnostics DISABLE ROW LEVEL SECURITY;

-- Reseta políticas existentes de 'diagnostics'
DROP POLICY IF EXISTS "Gerenciar próprios diagnósticos" ON public.diagnostics;
DROP POLICY IF EXISTS "Mentores e Administradores podem consultar diagnósticos" ON public.diagnostics;

-- Criação das políticas para 'diagnostics'
CREATE POLICY "Gerenciar próprios diagnósticos" 
    ON public.diagnostics FOR ALL 
    USING (auth.uid() = user_id);

CREATE POLICY "Mentores e Administradores podem consultar diagnósticos"
    ON public.diagnostics FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('coach', 'admin')
        )
    );


-- 3. TABELA DE DIÁRIO DE REGISTRO / LOGBOOK (journals)
CREATE TABLE IF NOT EXISTS public.journals (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    data DATE NOT NULL DEFAULT CURRENT_DATE,
    energia NUMERIC DEFAULT 5,
    confianca NUMERIC DEFAULT 5,
    clareza NUMERIC DEFAULT 5,
    presenca NUMERIC DEFAULT 5,
    motivacao NUMERIC DEFAULT 5,
    ansiedade NUMERIC DEFAULT 5,
    recuperacao NUMERIC DEFAULT 5,
    como_estou_hoje TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.journals DISABLE ROW LEVEL SECURITY;

-- Reseta políticas de 'journals'
DROP POLICY IF EXISTS "Gerenciar próprios diários" ON public.journals;
DROP POLICY IF EXISTS "Mentores e Administradores podem consultar diários" ON public.journals;

-- Criação das políticas para 'journals'
CREATE POLICY "Gerenciar próprios diários" 
    ON public.journals FOR ALL 
    USING (auth.uid() = user_id);

CREATE POLICY "Mentores e Administradores podem consultar diários"
    ON public.journals FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('coach', 'admin')
        )
    );


-- 4. TABELA DE CAMPEONATOS E EVENTOS (events)
CREATE TABLE IF NOT EXISTS public.events (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    tipo TEXT DEFAULT 'treino',
    data_inicio DATE NOT NULL,
    data_fim DATE,
    localizacao TEXT,
    descricao TEXT,
    status TEXT DEFAULT 'agendado',
    resultado TEXT,
    correlacao_emocional TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.events DISABLE ROW LEVEL SECURITY;

-- Reseta políticas de 'events'
DROP POLICY IF EXISTS "Gerenciar próprios eventos" ON public.events;
DROP POLICY IF EXISTS "Mentores e Administradores podem consultar eventos" ON public.events;

-- Criação das políticas para 'events'
CREATE POLICY "Gerenciar próprios eventos" 
    ON public.events FOR ALL 
    USING (auth.uid() = user_id);

CREATE POLICY "Mentores e Administradores podem consultar eventos"
    ON public.events FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('coach', 'admin')
        )
    );


-- 5. TABELA DE LOGS DE PROTOCOLOS (protocols_usage)
CREATE TABLE IF NOT EXISTS public.protocols_usage (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    protocolo_tipo TEXT NOT NULL,
    data TEXT NOT NULL,
    duracao_minutos NUMERIC DEFAULT 10,
    foco_antes NUMERIC DEFAULT 5,
    foco_depois NUMERIC DEFAULT 8,
    impacto_emocional TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.protocols_usage DISABLE ROW LEVEL SECURITY;

-- Reseta políticas de 'protocols_usage'
DROP POLICY IF EXISTS "Gerenciar próprios logs de protocolo" ON public.protocols_usage;
DROP POLICY IF EXISTS "Mentores e Administradores podem consultar logs de protocolo" ON public.protocols_usage;

-- Criação das políticas para 'protocols_usage'
CREATE POLICY "Gerenciar próprios logs de protocolo" 
    ON public.protocols_usage FOR ALL 
    USING (auth.uid() = user_id);

CREATE POLICY "Mentores e Administradores podem consultar logs de protocolo"
    ON public.protocols_usage FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('coach', 'admin')
        )
    );


-- 6. TABELA DE RELATÓRIO PÓS-COMPETIÇÃO (post_reports)
CREATE TABLE IF NOT EXISTS public.post_reports (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    evento_id TEXT,
    evento_nome TEXT NOT NULL,
    resultado TEXT,
    emocoes_pre TEXT,
    emocoes_durante TEXT,
    emocoes_pos TEXT,
    aprendizados TEXT,
    ajustes_mindset TEXT,
    data_registro DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.post_reports DISABLE ROW LEVEL SECURITY;

-- Reseta políticas de 'post_reports'
DROP POLICY IF EXISTS "Gerenciar próprios relatórios pós-evento" ON public.post_reports;
DROP POLICY IF EXISTS "Mentores e Administradores podem consultar relatórios pós-evento" ON public.post_reports;

-- Criação das políticas para 'post_reports'
CREATE POLICY "Gerenciar próprios relatórios pós-evento" 
    ON public.post_reports FOR ALL 
    USING (auth.uid() = user_id);

CREATE POLICY "Mentores e Administradores podem consultar relatórios pós-evento"
    ON public.post_reports FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('coach', 'admin')
        )
    );


-- 7. TABELA DE MEMÓRIAS DA JORNADA INTERATIVA (documentary)
CREATE TABLE IF NOT EXISTS public.documentary (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    descricao TEXT,
    tipo TEXT DEFAULT 'foto',
    media_url TEXT,
    data DATE NOT NULL DEFAULT CURRENT_DATE,
    categoria TEXT DEFAULT 'Geral',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.documentary DISABLE ROW LEVEL SECURITY;

-- Reseta políticas de 'documentary'
DROP POLICY IF EXISTS "Gerenciar próprio documentário" ON public.documentary;
DROP POLICY IF EXISTS "Mentores e Administradores podem consultar documentário" ON public.documentary;

-- Criação das políticas para 'documentary'
CREATE POLICY "Gerenciar próprio documentário" 
    ON public.documentary FOR ALL 
    USING (auth.uid() = user_id);

CREATE POLICY "Mentores e Administradores podem consultar documentário"
    ON public.documentary FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('coach', 'admin')
        )
    );


-- ====================================================================
-- SEÇÃO C: INSERÇÃO DE DADOS INICIAIS (SEED DE ELITE - GUIGUI 2026)
-- ====================================================================
-- Use os comandos abaixo para limpar o lixo de simulação anterior e
-- popular as tabelas principais com a trajetória e calendário do Wiggolly.

-- 1. LIMPAR DADOS ANTIGOS (OPCIONAL - Cuidado em produção)
-- TRUNCATE public.mentors CASCADE;
-- DELETE FROM public.events;
-- DELETE FROM public.journals;
-- DELETE FROM public.diagnostics;

-- 2. RESET/SEED DE MENTORES PADRÃO (Sua equipe técnica)
INSERT INTO public.mentors (id, nome, email, especialidade, telefone, regiao, atletas_maximos)
VALUES (
    'mentor-1',
    'Frederico Camargo',
    'frederico.camargo@onda.com',
    'Mentor Cognitivo de Elite (Autor do Método O.N.D.A.)',
    '+55 (12) 99876-5432',
    'Litoral Norte SP / Saquarema',
    10
)
ON CONFLICT (id) DO UPDATE SET
    nome = EXCLUDED.nome,
    email = EXCLUDED.email,
    especialidade = EXCLUDED.especialidade;


-- 3. SEED DOS SEUS CAMPEONATOS E EVENTOS REAIS DE 2026
-- Nota: Para que estes dados apareçam para o seu usuário logado no Supabase,
-- substitua 'COLIQUE_AQUI_O_UUID_DO_SEU_ATLETA' pelo UUID do usuário criado/cadastrado.
-- Ex: 'df04c7fb-65b1-41fb-996b-07bbf9105ca2'

-- Se desejar rodar em lote como rascunho de migração com um UUID temporário ou associado:
-- INSERT INTO public.events (id, user_id, titulo, tipo, data_inicio, data_fim, localizacao, descricao, status, resultado, correlacao_emocional)
-- VALUES 
-- ('e1', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', '1a Etapa - Taíba CE 10K (CBSURF)', 'campeonato', '2026-02-21', '2026-03-01', 'Taíba, Ceará, Brasil', 'Abertura oficial do circuito nacional profissional CBSURF em ondas tubulares no Ceará.', 'concluido', '2º R. (Classificado no 2º Round)', 'Estreia sólida com excelente leitura de onda, embora com sutil ansiedade na bateria de abertura.'),
-- ('e2', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', 'LAYBACK PRO Taíba q.s 4K (WSL)', 'campeonato', '2026-03-11', '2026-03-15', 'Taíba, Ceará, Brasil', 'Etapa QS 4.000 da WSL no Nordeste brasileiro trazendo forte concorrência internacional.', 'concluido', '5º Lugar (Quartas de Final - 5º lg)', 'Excelente atuação conectando manobras de borda pesadas. Perdeu por detalhe de décimo de nota nos minutos finais, mas sem desespero.'),
-- ('e3', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', 'LAYBACK PRO Floripa q.s 4K (WSL)', 'campeonato', '2026-03-18', '2026-03-22', 'Praia Mole, Florianópolis, Brasil', 'Etapa clássica e rigorosa da WSL na tradicional Praia Mole, exigindo leitura tática precisa.', 'concluido', '16º R. (Round of 16)', 'Teve episódios pós-erro de insatisfação ("remoendo porquê" sob mar flat), o que borrou a leitura de séries secundárias.'),
-- ('e4', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', '(1) Circ. Banco do Brasil IMBITUBA q.s 6K (WSL)', 'campeonato', '2026-03-25', '2026-03-29', 'Praia da Vila, Imbituba, Santa Catarina, Brasil', 'Primeira etapa importante do Circuito Banco do Brasil em ondas pesadas de fundo de areia.', 'concluido', '2º R. (Avançado com maestria)', 'Conexão profunda sob pressão de ranking regional. Resiliência ativa recuperando sua melhor rampa em esquerdas esticadas.'),
-- ('e5', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', '(2) Circ. Banco do Brasil ITAMAMBUCA q.s 4K (WSL)', 'campeonato', '2026-04-30', '2026-05-03', 'Praia de Itamambuca, Ubatuba, São Paulo, Brasil', 'Competir de volta ao lar sob a torcida local. Exige forte blindagem tática no pilar de Pressão.', 'concluido', 'Avançado ao Round Principal', 'Altíssimo engajamento familiar e paz interior correndo em Itamambuca. Neutralizou distrações de bastidores perfeitamente.'),
-- ('e6', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', '2a Etapa - IPOJUCA - Porto de Galinhas 10K (CBSURF)', 'campeonato', '2026-05-09', '2026-05-17', 'Porto de Galinhas, Ipojuca, Pernambuco, Brasil', 'Segunda etapa de 10.000 pontos do circuito nacional em ondas rápidas de recife de coral.', 'concluido', 'Round de Oitavas', 'Utilizou o reset neurofisiológico respiratório antes de entrar na água para dissipar ansiedade térmica.'),
-- ('e7', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', 'LAYBACK PRO Prainha q.s 4K (WSL)', 'campeonato', '2026-07-08', '2026-07-12', 'Prainha, Rio de Janeiro, Brasil', 'Etapa que exige refinamento físico extremo e descompressão rápida em ondas com correnteza.', 'agendado', NULL, NULL),
-- ('e8', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', '3a Etapa - Itamambuca 10K (CBSURF)', 'campeonato', '2026-07-18', '2026-07-26', 'Praia de Itamambuca, Ubatuba, São Paulo, Brasil', 'Etapa clássica e decisiva de 10.000 pontos no berço do atleta. Foco total em alinhar energia com a torcida familiar.', 'agendado', NULL, NULL),
-- ('e9', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', '(3) Circ. Banco do Brasil NATAL q.s 4K (WSL)', 'campeonato', '2026-08-07', '2026-08-09', 'Praia de Ponta Negra, Natal, Rio Grande do Norte, Brasil', 'Terceira bateria do circuito regional norte-nordeste da WSL. Desafio em águas quentes e ventosas.', 'agendado', NULL, NULL),
-- ('e10', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', '(4) Circ. Banco do Brasil q.s 4K (WSL)', 'campeonato', '2026-09-04', '2026-09-06', 'Local a definir, Brasil', 'Penúltimo evento de 4.000 pontos para consolidação de pontuação no corte classificatório regional.', 'agendado', NULL, NULL),
-- ('e11', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', 'REMA SAQUAREMA surf fest q.s 6K (WSL)', 'campeonato', '2026-09-14', '2026-09-20', 'Praia de Itaúna, Saquarema, Rio de Janeiro, Brasil', 'O épico Saquarema Surf Fest em ondas pesadas e potentes. Palco de glórias consagradas de Wiggolly.', 'agendado', NULL, NULL),
-- ('e12', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', '4a Etapa - GUARDA DO EMBAU 10K (CBSURF)', 'campeonato', '2026-11-07', '2026-11-15', 'Guarda do Embaú, Santa Catarina, Brasil', 'Etapa de altíssimo nível do circuito nacional em uma das ondas mais místicas e perfeitas de esquerda do Sul.', 'agendado', NULL, NULL),
-- ('e13', 'SUBSTITUIR-PELO-UUID-DO-ATLETA', '(5) Circ. Banco do Brasil q.s 2K (WSL)', 'campeonato', '2026-12-10', '2026-12-13', 'Local a definir, Brasil', 'A grande final de sprint decisivo do circuito regional QS visando o acesso Challenger e corte do CT.', 'agendado', NULL, NULL);

