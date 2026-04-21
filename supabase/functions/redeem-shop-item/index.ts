import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // User client — for identity verification
    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { item_id } = await req.json();
    if (!item_id) {
      return new Response(JSON.stringify({ error: 'item_id is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Service role client — for elevated DB access
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // 1. Fetch item
    const { data: item, error: itemError } = await adminClient
      .from('shop_items')
      .select('id, name, cost_points, is_active, stock')
      .eq('id', item_id)
      .single();

    if (itemError || !item) {
      return new Response(JSON.stringify({ error: 'Item not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!item.is_active) {
      return new Response(JSON.stringify({ error: 'Item is not available' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (item.stock !== null && item.stock <= 0) {
      return new Response(JSON.stringify({ error: 'Item is out of stock' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Check user wallet balance
    const { data: wallet, error: walletError } = await adminClient
      .from('wallets')
      .select('balance')
      .eq('user_id', user.id)
      .single();

    if (walletError || !wallet) {
      return new Response(JSON.stringify({ error: 'Wallet not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (wallet.balance < item.cost_points) {
      return new Response(JSON.stringify({ error: 'Insufficient balance' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 3. Deduct points via award_points (negative amount)
    const { error: deductError } = await adminClient.rpc('award_points', {
      _user_id: user.id,
      _amount: -item.cost_points,
      _type: 'shop_redemption',
      _reference_id: item.id,
      _description: `Shop: ${item.name}`,
    });

    if (deductError) {
      console.error('Deduct error:', deductError);
      return new Response(JSON.stringify({ error: 'Failed to deduct points' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 4. Record redemption
    const { error: redemptionError } = await adminClient
      .from('shop_redemptions')
      .insert({
        user_id: user.id,
        item_id: item.id,
        points_spent: item.cost_points,
        status: 'pending',
      });

    if (redemptionError) {
      console.error('Redemption insert error:', redemptionError);
      return new Response(JSON.stringify({ error: 'Failed to record redemption' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 5. Decrement stock if applicable
    if (item.stock !== null) {
      await adminClient
        .from('shop_items')
        .update({ stock: item.stock - 1 })
        .eq('id', item.id);
    }

    // Notify user about redemption
    await adminClient.rpc('notify_user', {
      _user_id: user.id,
      _type: 'shop_redemption_update',
      _title: 'Redemption Submitted!',
      _message: `Your redemption of "${item.name}" for ${item.cost_points} BP has been submitted and is pending fulfillment.`,
      _link: '/shop',
    });

    return new Response(JSON.stringify({ success: true, item_name: item.name, points_spent: item.cost_points }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    console.error('Unexpected error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
