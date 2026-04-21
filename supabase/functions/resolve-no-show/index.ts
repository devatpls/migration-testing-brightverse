import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller is authenticated
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Not authenticated");

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) throw new Error("Not authenticated");

    const { match_id } = await req.json();
    if (!match_id) throw new Error("match_id required");

    // Fetch match
    const { data: match, error: matchErr } = await supabase
      .from("matches")
      .select("*, tournaments(match_duration_minutes, id, name, points_per_match_win)")
      .eq("id", match_id)
      .single();

    if (matchErr || !match) throw new Error("Match not found");

    // Validate: no_show must be active and caller is the one who claimed it
    if (!match.no_show_claimed_at || !match.no_show_claimed_by) {
      throw new Error("No active no-show claim on this match");
    }

    if (match.no_show_claimed_by !== user.id) {
      throw new Error("Only the player who claimed no-show can resolve it");
    }

    // Check 5 minutes have passed
    const claimedAt = new Date(match.no_show_claimed_at).getTime();
    const fiveMinutes = 5 * 60 * 1000;
    if (Date.now() < claimedAt + fiveMinutes) {
      throw new Error("5-minute countdown has not expired yet");
    }

    // Match must still be in an active state
    if (!["pending", "in_progress"].includes(match.status)) {
      throw new Error("Match is no longer in an active state");
    }

    // The winner is the player who claimed no-show (opponent didn't show)
    const winnerId = match.no_show_claimed_by;

    // Set match as completed with winner
    await supabase
      .from("matches")
      .update({
        winner_id: winnerId,
        status: "completed",
        reviewed_at: new Date().toISOString(),
        no_show_claimed_at: null,
        no_show_claimed_by: null,
      })
      .eq("id", match_id);

    // Award 5 BP default match win bonus
    await supabase.rpc("award_points", {
      _user_id: winnerId,
      _amount: 5,
      _type: "default_match_win",
      _reference_id: match_id,
      _description: "Match win bonus (no-show win)",
    });

    // Award 10 XP for match win
    await supabase.rpc("award_xp", {
      _user_id: winnerId,
      _amount: 10,
      _type: "match_win_xp",
      _reference_id: match_id,
      _description: "Match win XP (no-show win)",
    });

    // Notify winner of no-show win
    await supabase.rpc("notify_user", {
      _user_id: winnerId,
      _type: "no_show_win",
      _title: "You Won by No-Show!",
      _message: `Your opponent didn't show up for your match in "${match.tournaments?.name ?? 'the tournament'}". You've been awarded the win!`,
      _link: `/tournaments/${match.tournament_id}`,
    });

    // Notify the no-show player (loser)
    const loserId = match.player1_id === winnerId ? match.player2_id : match.player1_id;
    if (loserId) {
      await supabase.rpc("notify_user", {
        _user_id: loserId,
        _type: "no_show_loss",
        _title: "You Were Marked as No-Show",
        _message: `You didn't show up for your match in "${match.tournaments?.name ?? 'the tournament'}". Your opponent has been awarded the win.`,
        _link: `/tournaments/${match.tournament_id}`,
      });
    }

    // Log match history
    await supabase.from("match_history").insert({
      match_id: match_id,
      action: "NO_SHOW_AUTO_WIN",
      performed_by: user.id,
      winner_id: winnerId,
    });

    // Advance winner to next bracket match
    const { data: allMatches } = await supabase
      .from("matches")
      .select("round, match_number")
      .eq("tournament_id", match.tournament_id);

    if (match.match_number && allMatches) {
      const firstRoundMatches = allMatches.filter((m: any) => m.round === 1);
      const totalFirstRound = firstRoundMatches.length;
      const nextMatchNum = totalFirstRound + Math.ceil(match.match_number / 2);
      const slot = match.match_number % 2 === 1 ? "player1_id" : "player2_id";
      const nextMatch = allMatches.find((m: any) => m.match_number === nextMatchNum);
      if (nextMatch) {
        await supabase
          .from("matches")
          .update({ [slot]: winnerId })
          .eq("tournament_id", match.tournament_id)
          .eq("match_number", nextMatchNum);
      }
    }

    return new Response(
      JSON.stringify({ success: true, winner_id: winnerId }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
