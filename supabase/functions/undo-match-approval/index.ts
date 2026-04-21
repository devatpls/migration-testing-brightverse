import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify caller is admin
    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: isAdmin } = await adminClient.rpc("has_role", {
      _user_id: user.id,
      _role: "admin",
    });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { match_id, reason } = await req.json();
    if (!match_id || typeof match_id !== "string") {
      return new Response(JSON.stringify({ error: "match_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch the match
    const { data: match, error: matchErr } = await adminClient
      .from("matches")
      .select("*, tournament:tournaments(name, points_per_match_win)")
      .eq("id", match_id)
      .single();

    if (matchErr || !match) {
      return new Response(JSON.stringify({ error: "Match not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (match.status !== "completed") {
      return new Response(
        JSON.stringify({ error: "Only completed matches can be undone" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const winnerId = match.winner_id;
    const tournamentPts = match.tournament?.points_per_match_win ?? 10;

    // 1. Reverse rewards for the winner
    if (winnerId) {
      // Deduct 5 BP (default_match_win) + tournament points_per_match_win BP + 10 XP
      const totalBpToDeduct = 5 + tournamentPts;

      // Deduct BP
      await adminClient
        .from("wallets")
        .update({
          balance: adminClient.rpc ? undefined : undefined, // handled below
        });

      // Use raw SQL via RPC isn't available, so update directly with service role
      const { data: wallet } = await adminClient
        .from("wallets")
        .select("balance, xp, total_earned")
        .eq("user_id", winnerId)
        .single();

      if (wallet) {
        await adminClient
          .from("wallets")
          .update({
            balance: Math.max(0, wallet.balance - totalBpToDeduct),
            xp: Math.max(0, wallet.xp - 10),
            total_earned: Math.max(0, wallet.total_earned - totalBpToDeduct),
          })
          .eq("user_id", winnerId);

        // Log reversal transactions
        await adminClient.from("wallet_transactions").insert([
          {
            user_id: winnerId,
            amount: -totalBpToDeduct,
            type: "match_approval_reversed",
            reference_id: match_id,
            description: `Reversed match win rewards (undo approval) in ${match.tournament?.name ?? "tournament"}`,
          },
        ]);
      }
    }

    // 2. Remove winner from next bracket slot
    if (winnerId && match.match_number) {
      // Calculate next match
      const { data: firstRoundMatches } = await adminClient
        .from("matches")
        .select("match_number")
        .eq("tournament_id", match.tournament_id)
        .eq("round", 1);

      if (firstRoundMatches) {
        const totalFirstRound = firstRoundMatches.length;
        const nextMatchNum = totalFirstRound + Math.ceil(match.match_number / 2);
        const slot = match.match_number % 2 === 1 ? "player1_id" : "player2_id";

        // Check if next match exists and hasn't progressed
        const { data: nextMatch } = await adminClient
          .from("matches")
          .select("id, status")
          .eq("tournament_id", match.tournament_id)
          .eq("match_number", nextMatchNum)
          .single();

        if (nextMatch && nextMatch.status === "pending") {
          await adminClient
            .from("matches")
            .update({ [slot]: null })
            .eq("id", nextMatch.id);
        }
      }
    }

    // 3. Revert match status
    await adminClient
      .from("matches")
      .update({
        status: "pending_review",
        winner_id: null,
        player1_score: null,
        player2_score: null,
        reviewed_by: null,
        reviewed_at: null,
      })
      .eq("id", match_id);

    // 4. Audit log
    await adminClient.from("match_history").insert({
      match_id,
      action: "APPROVAL_UNDONE",
      performed_by: user.id,
    });

    await adminClient.from("admin_audit_log").insert({
      admin_id: user.id,
      entity_type: "MATCH",
      entity_id: match_id,
      action: "UNDO_APPROVAL",
      reason: reason || "Admin undid match approval",
      metadata: { previous_winner: winnerId },
    });

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
