import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Find matches scheduled within next 15 minutes that haven't been reminded
    const now = new Date();
    const fifteenMinLater = new Date(now.getTime() + 15 * 60 * 1000);

    const { data: matches, error } = await supabase
      .from("matches")
      .select("id, tournament_id, player1_id, player2_id, scheduled_at, match_number")
      .eq("status", "pending")
      .eq("reminder_sent", false)
      .gte("scheduled_at", now.toISOString())
      .lte("scheduled_at", fifteenMinLater.toISOString());

    if (error) throw error;

    if (!matches || matches.length === 0) {
      return new Response(JSON.stringify({ reminded: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let reminded = 0;

    for (const match of matches) {
      // Get tournament name
      const { data: tournament } = await supabase
        .from("tournaments")
        .select("name")
        .eq("id", match.tournament_id)
        .single();

      const tName = tournament?.name ?? "Tournament";
      const playerIds = [match.player1_id, match.player2_id].filter(Boolean);

      for (const pid of playerIds) {
        await supabase.rpc("notify_user", {
          _user_id: pid,
          _type: "match_reminder",
          _title: "Match Starting Soon!",
          _message: `Your match #${match.match_number ?? ""} in "${tName}" starts in less than 15 minutes. Get ready!`,
          _link: `/tournaments/${match.tournament_id}`,
        });
      }

      await supabase
        .from("matches")
        .update({ reminder_sent: true })
        .eq("id", match.id);

      reminded++;
    }

    return new Response(JSON.stringify({ reminded }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
