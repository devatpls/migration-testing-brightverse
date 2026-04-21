import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@17.7.0?target=deno&no-check";

const cryptoProvider = Stripe.createSubtleCryptoProvider();

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, stripe-signature, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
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
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const stripe = new Stripe(stripeKey, { apiVersion: "2024-12-18.acacia" });

    const body = await req.text();

    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    let event: Stripe.Event;

    if (webhookSecret) {
      const signature = req.headers.get("stripe-signature");
      if (!signature) {
        return new Response(
          JSON.stringify({ error: "Missing stripe-signature header" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret, undefined, cryptoProvider);
    } else {
      event = JSON.parse(body) as Stripe.Event;
    }

    // ── checkout.session.completed ──
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const { tournament_id, user_id, in_game_username } = session.metadata || {};

      if (!tournament_id || !user_id) {
        console.error("Missing metadata in session:", session.id);
        return new Response(JSON.stringify({ error: "Missing metadata" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await adminClient
        .from("tournament_payments")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("stripe_session_id", session.id);

      const { data: existing } = await adminClient
        .from("participants")
        .select("id")
        .eq("tournament_id", tournament_id)
        .eq("user_id", user_id)
        .maybeSingle();

      if (!existing) {
        const { error: insertError } = await adminClient
          .from("participants")
          .insert({
            tournament_id,
            user_id,
            in_game_username: in_game_username || null,
          });

        if (insertError) {
          console.error("Error inserting participant:", insertError);
          return new Response(JSON.stringify({ error: "Failed to register participant" }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        await adminClient.from("wallet_transactions").insert({
          user_id,
          amount: -(session.amount_total ? session.amount_total / 100 : 0),
          type: "tournament_entry_aed",
          reference_id: tournament_id,
          description: `AED entry fee for tournament`,
        });

        await adminClient.rpc("award_points", {
          _user_id: user_id,
          _amount: 10,
          _type: "participation_bonus",
          _reference_id: tournament_id,
          _description: "Participation bonus for joining tournament",
        });

        await adminClient.rpc("award_xp", {
          _user_id: user_id,
          _amount: 10,
          _type: "registration_xp",
          _reference_id: tournament_id,
          _description: "Registration XP for joining tournament",
        });

        const { data: tournamentData } = await adminClient
          .from("tournaments")
          .select("name")
          .eq("id", tournament_id)
          .single();

        await adminClient.rpc("notify_user", {
          _user_id: user_id,
          _type: "tournament_registration",
          _title: "You're Registered!",
          _message: `You've successfully joined "${tournamentData?.name ?? "the tournament"}". Good luck!`,
          _link: `/tournaments/${tournament_id}`,
        });
      }

      console.log(`Payment completed: user ${user_id} joined tournament ${tournament_id}`);
    }

    // ── checkout.session.expired (payment failed / abandoned) ──
    if (event.type === "checkout.session.expired") {
      const session = event.data.object as Stripe.Checkout.Session;

      const { data: payment } = await adminClient
        .from("tournament_payments")
        .select("id, user_id, tournament_id")
        .eq("stripe_session_id", session.id)
        .maybeSingle();

      if (payment) {
        await adminClient
          .from("tournament_payments")
          .update({ status: "failed" })
          .eq("id", payment.id);

        const { data: tournamentData } = await adminClient
          .from("tournaments")
          .select("name")
          .eq("id", payment.tournament_id)
          .single();

        await adminClient.rpc("notify_user", {
          _user_id: payment.user_id,
          _type: "payment_failed",
          _title: "Payment Not Completed",
          _message: `Your payment for "${tournamentData?.name ?? "the tournament"}" was not completed. You can try joining again.`,
          _link: `/tournaments/${payment.tournament_id}`,
        });

        console.log(`Payment expired for session ${session.id}, user ${payment.user_id}`);
      }
    }

    // ── charge.refunded ──
    if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId = charge.payment_intent as string;

      // Look up the checkout session that created this payment intent
      let sessionId: string | null = null;
      if (paymentIntentId) {
        const sessions = await stripe.checkout.sessions.list({
          payment_intent: paymentIntentId,
          limit: 1,
        });
        if (sessions.data.length > 0) {
          sessionId = sessions.data[0].id;
        }
      }

      if (!sessionId) {
        console.log("No checkout session found for refunded charge:", charge.id);
        return new Response(JSON.stringify({ received: true }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: payment } = await adminClient
        .from("tournament_payments")
        .select("id, user_id, tournament_id, amount_aed")
        .eq("stripe_session_id", sessionId)
        .maybeSingle();

      if (payment) {
        // Mark payment as refunded
        await adminClient
          .from("tournament_payments")
          .update({ status: "refunded" })
          .eq("id", payment.id);

        // Remove participant
        await adminClient
          .from("participants")
          .delete()
          .eq("tournament_id", payment.tournament_id)
          .eq("user_id", payment.user_id);

        // Reverse wallet: credit back the AED amount
        await adminClient.from("wallet_transactions").insert({
          user_id: payment.user_id,
          amount: payment.amount_aed,
          type: "tournament_refund_aed",
          reference_id: payment.tournament_id,
          description: "Refund for tournament entry fee",
        });

        // Revoke 10 BP participation bonus
        await adminClient.rpc("award_points", {
          _user_id: payment.user_id,
          _amount: -10,
          _type: "participation_bonus_revoked",
          _reference_id: payment.tournament_id,
          _description: "Revoked participation bonus due to refund",
        });

        // Revoke 10 XP registration bonus
        await adminClient.rpc("award_xp", {
          _user_id: payment.user_id,
          _amount: -10,
          _type: "registration_xp_revoked",
          _reference_id: payment.tournament_id,
          _description: "Revoked registration XP due to refund",
        });

        const { data: tournamentData } = await adminClient
          .from("tournaments")
          .select("name")
          .eq("id", payment.tournament_id)
          .single();

        await adminClient.rpc("notify_user", {
          _user_id: payment.user_id,
          _type: "payment_refunded",
          _title: "Refund Processed",
          _message: `Your entry fee for "${tournamentData?.name ?? "the tournament"}" has been refunded.`,
          _link: `/tournaments/${payment.tournament_id}`,
        });

        console.log(`Refund processed for user ${payment.user_id}, tournament ${payment.tournament_id}`);
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Webhook error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
