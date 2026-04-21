
CREATE TABLE public.player_game_ids (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  game text NOT NULL,
  in_game_username text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, game)
);

ALTER TABLE public.player_game_ids ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own game ids" ON public.player_game_ids
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own game ids" ON public.player_game_ids
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own game ids" ON public.player_game_ids
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own game ids" ON public.player_game_ids
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
