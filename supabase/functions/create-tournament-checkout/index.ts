import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@17.7.0?target=deno&no-check";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } =
      await userClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    // Parse body
    const { tournament_id, in_game_username, success_url, cancel_url } =
      await req.json();

    if (!tournament_id || !in_game_username) {
      return new Response(
        JSON.stringify({ error: "tournament_id and in_game_username required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Use service role client for DB operations
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch tournament
    const { data: tournament, error: tErr } = await adminClient
      .from("tournaments")
      .select("id, name, entry_fee_aed, status")
      .eq("id", tournament_id)
      .single();

    if (tErr || !tournament) {
      return new Response(
        JSON.stringify({ error: "Tournament not found" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (tournament.status !== "open") {
      return new Response(
        JSON.stringify({ error: "Tournament is not open for registration" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!tournament.entry_fee_aed || tournament.entry_fee_aed <= 0) {
      return new Response(
        JSON.stringify({ error: "This tournament has no AED entry fee" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Check not already a participant
    const { data: existing } = await adminClient
      .from("participants")
      .select("id")
      .eq("tournament_id", tournament_id)
      .eq("user_id", userId)
      .maybeSingle();

    if (existing) {
      return new Response(
        JSON.stringify({ error: "Already registered for this tournament" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Check for existing pending payment
    const { data: existingPayment } = await adminClient
      .from("tournament_payments")
      .select("id, stripe_session_id")
      .eq("tournament_id", tournament_id)
      .eq("user_id", userId)
      .eq("status", "pending")
      .maybeSingle();

    // If there's already a pending payment, delete it so we can create a new one
    if (existingPayment) {
      await adminClient
        .from("tournament_payments")
        .delete()
        .eq("id", existingPayment.id);
    }

    // Create Stripe Checkout Session
    const stripe = new Stripe(stripeKey, { apiVersion: "2024-12-18.acacia" });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      currency: "aed",
      line_items: [
        {
          price_data: {
            currency: "aed",
            product_data: {
              name: `Tournament Entry: ${tournament.name}`,
              description: `Entry fee for ${tournament.name}`,
            },
            unit_amount: tournament.entry_fee_aed * 100, // Convert to fils
          },
          quantity: 1,
        },
      ],
      metadata: {
        tournament_id,
        user_id: userId,
        in_game_username,
      },
      success_url:
        success_url ||
        `${req.headers.get("origin")}/tournaments/${tournament_id}?payment=success`,
      cancel_url:
        cancel_url ||
        `${req.headers.get("origin")}/tournaments/${tournament_id}?payment=cancelled`,
    });

    // Store pending payment record
    await adminClient.from("tournament_payments").insert({
      tournament_id,
      user_id: userId,
      stripe_session_id: session.id,
      amount_aed: tournament.entry_fee_aed,
      status: "pending",
      in_game_username,
    });

    return new Response(
      JSON.stringify({ checkout_url: session.url, session_id: session.id }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    console.error("Error creating checkout:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
