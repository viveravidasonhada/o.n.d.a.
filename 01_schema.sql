-- ============================================================================
-- O.N.D.A. PROJECT - SUPABASE V2.0 MIGRATION - SCHEMA
-- ============================================================================

-- 1. ENUMS & EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('athlete', 'coach', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE session_status AS ENUM ('in_progress', 'completed', 'aborted');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE activation_status AS ENUM ('active', 'archived');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. TABLES

-- PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    avatar_url TEXT,
    role user_role NOT NULL DEFAULT 'athlete',
    primary_coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- STATE_DEFINITIONS
CREATE TABLE IF NOT EXISTS public.state_definitions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TRANSITION_DEFINITIONS
CREATE TABLE IF NOT EXISTS public.transition_definitions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ACTIVATION_DEFINITIONS
CREATE TABLE IF NOT EXISTS public.activation_definitions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    route TEXT,
    category TEXT NOT NULL,
    description TEXT,
    estimated_duration INTEGER NOT NULL CHECK (estimated_duration > 0),
    version TEXT NOT NULL DEFAULT 'v1.0',
    status activation_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- SESSIONS
CREATE TABLE IF NOT EXISTS public.sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    athlete_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    session_number INTEGER,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    duration INTEGER, -- Em segundos
    status session_status NOT NULL DEFAULT 'in_progress',
    trigger_source TEXT,
    context TEXT,
    completion_reason TEXT,
    initial_state_id UUID NOT NULL REFERENCES public.state_definitions(id) ON DELETE RESTRICT,
    final_state_id UUID REFERENCES public.state_definitions(id) ON DELETE RESTRICT,
    recommended_transition_id UUID REFERENCES public.transition_definitions(id) ON DELETE RESTRICT,
    recommended_activation_id UUID NOT NULL REFERENCES public.activation_definitions(id) ON DELETE RESTRICT,
    activation_executed_id UUID REFERENCES public.activation_definitions(id) ON DELETE RESTRICT,
    methodology_version TEXT NOT NULL DEFAULT 'v1.0',
    coach_version TEXT,
    app_version TEXT,
    activation_version TEXT,
    feedback_state TEXT,
    feedback_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- DIAGNOSTICS (Snapshot)
CREATE TABLE IF NOT EXISTS public.diagnostics (
    athlete_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    current_state_id UUID REFERENCES public.state_definitions(id) ON DELETE SET NULL,
    readiness_score NUMERIC NOT NULL CHECK (readiness_score >= 0 AND readiness_score <= 100),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- JOURNALS
CREATE TABLE IF NOT EXISTS public.journals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    athlete_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reference_date DATE NOT NULL DEFAULT CURRENT_DATE,
    energia INTEGER CHECK (energia >= 1 AND energia <= 10),
    confianca INTEGER CHECK (confianca >= 1 AND confianca <= 10),
    clareza INTEGER CHECK (clareza >= 1 AND clareza <= 10),
    presenca INTEGER CHECK (presenca >= 1 AND presenca <= 10),
    motivacao INTEGER CHECK (motivacao >= 1 AND motivacao <= 10),
    ansiedade INTEGER CHECK (ansiedade >= 1 AND ansiedade <= 10),
    recuperacao INTEGER CHECK (recuperacao >= 1 AND recuperacao <= 10),
    como_estou_hoje TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. TRIGGERS & FUNCTIONS
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at_profiles ON public.profiles;
CREATE TRIGGER set_updated_at_profiles
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_sessions ON public.sessions;
CREATE TRIGGER set_updated_at_sessions
BEFORE UPDATE ON public.sessions
FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_journals ON public.journals;
CREATE TRIGGER set_updated_at_journals
BEFORE UPDATE ON public.journals
FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_diagnostics ON public.diagnostics;
CREATE TRIGGER set_updated_at_diagnostics
BEFORE UPDATE ON public.diagnostics
FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

-- 4. INDEXES
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_primary_coach_id ON public.profiles(primary_coach_id);
CREATE INDEX IF NOT EXISTS idx_sessions_athlete_id ON public.sessions(athlete_id);
CREATE INDEX IF NOT EXISTS idx_sessions_coach_id ON public.sessions(coach_id);
CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON public.sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON public.sessions(status);
CREATE INDEX IF NOT EXISTS idx_sessions_activation_executed_id ON public.sessions(activation_executed_id);
CREATE INDEX IF NOT EXISTS idx_diagnostics_current_state_id ON public.diagnostics(current_state_id);
CREATE INDEX IF NOT EXISTS idx_journals_athlete_id ON public.journals(athlete_id);

-- 5. ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activation_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.state_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transition_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journals ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
DROP POLICY IF EXISTS "Users can read their own profile" ON public.profiles;
CREATE POLICY "Users can read their own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Coaches can read profiles of their athletes" ON public.profiles;
CREATE POLICY "Coaches can read profiles of their athletes" ON public.profiles
    FOR SELECT USING (auth.uid() = primary_coach_id);

DROP POLICY IF EXISTS "Athletes can read their coach profile" ON public.profiles;
CREATE POLICY "Athletes can read their coach profile" ON public.profiles
    FOR SELECT USING (
        id IN (SELECT primary_coach_id FROM public.profiles WHERE id = auth.uid())
    );

DROP POLICY IF EXISTS "Admins can do everything on profiles" ON public.profiles;
CREATE POLICY "Admins can do everything on profiles" ON public.profiles
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- State Definitions Policies
DROP POLICY IF EXISTS "Everyone can read active state definitions" ON public.state_definitions;
CREATE POLICY "Everyone can read active state definitions" ON public.state_definitions
    FOR SELECT USING (active = true);

DROP POLICY IF EXISTS "Admins can manage state definitions" ON public.state_definitions;
CREATE POLICY "Admins can manage state definitions" ON public.state_definitions
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- Transition Definitions Policies
DROP POLICY IF EXISTS "Everyone can read active transition definitions" ON public.transition_definitions;
CREATE POLICY "Everyone can read active transition definitions" ON public.transition_definitions
    FOR SELECT USING (active = true);

DROP POLICY IF EXISTS "Admins can manage transition definitions" ON public.transition_definitions;
CREATE POLICY "Admins can manage transition definitions" ON public.transition_definitions
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- Activation Definitions Policies
DROP POLICY IF EXISTS "Everyone can read active definitions" ON public.activation_definitions;
CREATE POLICY "Everyone can read active definitions" ON public.activation_definitions
    FOR SELECT USING (status = 'active');

DROP POLICY IF EXISTS "Admins can manage activation definitions" ON public.activation_definitions;
CREATE POLICY "Admins can manage activation definitions" ON public.activation_definitions
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- Sessions Policies
DROP POLICY IF EXISTS "Athletes can manage their own sessions" ON public.sessions;
CREATE POLICY "Athletes can manage their own sessions" ON public.sessions
    FOR ALL USING (auth.uid() = athlete_id);

DROP POLICY IF EXISTS "Coaches can read sessions of their athletes" ON public.sessions;
CREATE POLICY "Coaches can read sessions of their athletes" ON public.sessions
    FOR SELECT USING (
        athlete_id IN (SELECT id FROM public.profiles WHERE primary_coach_id = auth.uid())
    );

DROP POLICY IF EXISTS "Admins can manage all sessions" ON public.sessions;
CREATE POLICY "Admins can manage all sessions" ON public.sessions
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- Diagnostics Policies
DROP POLICY IF EXISTS "Athletes can manage their own diagnostics" ON public.diagnostics;
CREATE POLICY "Athletes can manage their own diagnostics" ON public.diagnostics
    FOR ALL USING (auth.uid() = athlete_id);

DROP POLICY IF EXISTS "Coaches can read diagnostics of their athletes" ON public.diagnostics;
CREATE POLICY "Coaches can read diagnostics of their athletes" ON public.diagnostics
    FOR SELECT USING (
        athlete_id IN (SELECT id FROM public.profiles WHERE primary_coach_id = auth.uid())
    );

DROP POLICY IF EXISTS "Admins can manage all diagnostics" ON public.diagnostics;
CREATE POLICY "Admins can manage all diagnostics" ON public.diagnostics
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- Journals Policies
DROP POLICY IF EXISTS "Athletes can manage their own journals" ON public.journals;
CREATE POLICY "Athletes can manage their own journals" ON public.journals
    FOR ALL USING (auth.uid() = athlete_id);

DROP POLICY IF EXISTS "Coaches can read journals of their athletes" ON public.journals;
CREATE POLICY "Coaches can read journals of their athletes" ON public.journals
    FOR SELECT USING (
        athlete_id IN (SELECT id FROM public.profiles WHERE primary_coach_id = auth.uid())
    );

DROP POLICY IF EXISTS "Admins can manage all journals" ON public.journals;
CREATE POLICY "Admins can manage all journals" ON public.journals
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );
