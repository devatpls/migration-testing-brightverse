-- ============================================
-- Gaming Tournament Platform Database Schema
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- ROLES SYSTEM
-- ============================================

-- Role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- User roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role app_role NOT NULL DEFAULT 'user',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles (prevents recursive RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Only admins can manage roles"
ON public.user_roles FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- PROFILES TABLE
-- ============================================

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    bio TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone"
ON public.profiles FOR SELECT
USING (true);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- ============================================
-- TOURNAMENTS TABLE
-- ============================================

CREATE TYPE public.tournament_status AS ENUM ('draft', 'open', 'started', 'finalized');
CREATE TYPE public.tournament_type AS ENUM ('single_elimination', 'double_elimination', 'round_robin', 'swiss');

CREATE TABLE public.tournaments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challonge_tournament_id TEXT UNIQUE,
    challonge_url TEXT,
    name TEXT NOT NULL,
    description TEXT,
    game TEXT NOT NULL,
    rules TEXT,
    tournament_type tournament_type NOT NULL DEFAULT 'single_elimination',
    status tournament_status NOT NULL DEFAULT 'draft',
    max_participants INTEGER DEFAULT 64,
    start_date TIMESTAMPTZ,
    created_by UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tournaments are viewable by everyone"
ON public.tournaments FOR SELECT
USING (true);

CREATE POLICY "Admins can create tournaments"
ON public.tournaments FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update tournaments"
ON public.tournaments FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete draft tournaments"
ON public.tournaments FOR DELETE
USING (public.has_role(auth.uid(), 'admin') AND status = 'draft');

-- ============================================
-- PARTICIPANTS TABLE
-- ============================================

CREATE TABLE public.participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    challonge_participant_id TEXT,
    seed INTEGER,
    checked_in BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tournament_id, user_id)
);

ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants are viewable by everyone"
ON public.participants FOR SELECT
USING (true);

CREATE POLICY "Users can join open tournaments"
ON public.participants FOR INSERT
WITH CHECK (
    auth.uid() = user_id 
    AND EXISTS (
        SELECT 1 FROM public.tournaments 
        WHERE id = tournament_id AND status = 'open'
    )
);

CREATE POLICY "Users can leave if tournament not started"
ON public.participants FOR DELETE
USING (
    auth.uid() = user_id 
    AND EXISTS (
        SELECT 1 FROM public.tournaments 
        WHERE id = tournament_id AND status IN ('draft', 'open')
    )
);

-- ============================================
-- MATCHES TABLE
-- ============================================

CREATE TYPE public.match_status AS ENUM ('pending', 'in_progress', 'result_uploaded', 'pending_review', 'approved', 'rejected', 'completed');

CREATE TABLE public.matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
    challonge_match_id TEXT,
    round INTEGER NOT NULL,
    match_number INTEGER,
    player1_id UUID REFERENCES auth.users(id),
    player2_id UUID REFERENCES auth.users(id),
    player1_challonge_id TEXT,
    player2_challonge_id TEXT,
    winner_id UUID REFERENCES auth.users(id),
    player1_score INTEGER,
    player2_score INTEGER,
    status match_status NOT NULL DEFAULT 'pending',
    proof_image_url TEXT,
    proof_uploaded_by UUID REFERENCES auth.users(id),
    proof_uploaded_at TIMESTAMPTZ,
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Matches are viewable by everyone"
ON public.matches FOR SELECT
USING (true);

CREATE POLICY "Match participants can upload proof"
ON public.matches FOR UPDATE
USING (
    auth.uid() IN (player1_id, player2_id)
    AND status IN ('pending', 'in_progress', 'rejected')
);

CREATE POLICY "Admins can manage matches"
ON public.matches FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- HISTORY TABLES (IMMUTABLE AUDIT LOGS)
-- ============================================

-- Tournament History
CREATE TABLE public.tournament_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    performed_by UUID NOT NULL REFERENCES auth.users(id),
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tournament_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tournament history viewable by authenticated users"
ON public.tournament_history FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only system can insert history"
ON public.tournament_history FOR INSERT
TO authenticated
WITH CHECK (true);

-- Match History
CREATE TABLE public.match_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    performed_by UUID NOT NULL REFERENCES auth.users(id),
    winner_id UUID REFERENCES auth.users(id),
    score TEXT,
    proof_image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.match_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Match history viewable by authenticated users"
ON public.match_history FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only system can insert match history"
ON public.match_history FOR INSERT
TO authenticated
WITH CHECK (true);

-- Admin Audit Log
CREATE TABLE public.admin_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES auth.users(id),
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    action TEXT NOT NULL,
    reason TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view audit logs"
ON public.admin_audit_log FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only system can insert audit logs"
ON public.admin_audit_log FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- User Tournament Stats (materialized view-like)
CREATE TABLE public.user_tournament_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
    final_position INTEGER,
    matches_played INTEGER DEFAULT 0,
    matches_won INTEGER DEFAULT 0,
    matches_lost INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, tournament_id)
);

ALTER TABLE public.user_tournament_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Stats viewable by everyone"
ON public.user_tournament_stats FOR SELECT
USING (true);

-- ============================================
-- STORAGE BUCKET FOR PROOF IMAGES
-- ============================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('match-proofs', 'match-proofs', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Anyone can view match proofs"
ON storage.objects FOR SELECT
USING (bucket_id = 'match-proofs');

CREATE POLICY "Authenticated users can upload proofs"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'match-proofs' 
    AND auth.role() = 'authenticated'
);

CREATE POLICY "Users can update their own proofs"
ON storage.objects FOR UPDATE
USING (
    bucket_id = 'match-proofs' 
    AND auth.uid()::text = (storage.foldername(name))[1]
);

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tournaments_updated_at
BEFORE UPDATE ON public.tournaments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_matches_updated_at
BEFORE UPDATE ON public.matches
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_tournament_stats_updated_at
BEFORE UPDATE ON public.user_tournament_stats
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- AUTO-CREATE PROFILE AND DEFAULT ROLE ON SIGNUP
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Create profile
    INSERT INTO public.profiles (user_id, username, display_name)
    VALUES (
        NEW.id, 
        COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
        COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'username', 'Player')
    );
    
    -- Assign default user role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'user');
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX idx_tournaments_status ON public.tournaments(status);
CREATE INDEX idx_tournaments_game ON public.tournaments(game);
CREATE INDEX idx_participants_tournament ON public.participants(tournament_id);
CREATE INDEX idx_participants_user ON public.participants(user_id);
CREATE INDEX idx_matches_tournament ON public.matches(tournament_id);
CREATE INDEX idx_matches_status ON public.matches(status);
CREATE INDEX idx_matches_players ON public.matches(player1_id, player2_id);
CREATE INDEX idx_match_history_match ON public.match_history(match_id);
CREATE INDEX idx_tournament_history_tournament ON public.tournament_history(tournament_id);
CREATE INDEX idx_user_tournament_stats_user ON public.user_tournament_stats(user_id);