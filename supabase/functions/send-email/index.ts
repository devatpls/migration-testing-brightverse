import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-trigger-source, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FROM_EMAIL = "noreply@brightverse.gg";
const REPLY_TO = "support@brightverse.gg";
const APP_URL = "https://brightverse-staging.proudlionstudios.com";

// Notification type → email subject mapping
const subjectMap: Record<string, string> = {
  new_tournament: "🎮 New Tournament Available!",
  match_reminder: "⚔️ Your Match Starts Soon!",
  match_win: "🏆 You Won Your Match!",
  payout_update: "💰 Payout Update",
  tournament_cancelled: "❌ Tournament Cancelled",
  welcome: "🎉 Welcome to BrightVerse!",
  tournament_registration: "✅ You're Registered!",
  tournament_starting: "🚀 Tournament Starting Soon!",
  match_scheduled: "📅 Your Match is Scheduled",
  match_result_rejected: "❌ Match Result Rejected",
  no_show_win: "🏆 You Won by No-Show!",
  no_show_loss: "⚠️ You Were Marked as No-Show",
  tournament_finished: "🏆 Tournament Results Are In!",
  shop_redemption_update: "🛒 Shop Redemption Update",
  account_banned: "⚠️ Account Restricted",
  disqualified: "🚫 You've Been Disqualified",
  default: "📬 BrightVerse Notification",
};

function buildEmailHtml(title: string, message: string, link?: string | null): string {
  const ctaButton = link
    ? `<tr>
        <td style="padding: 28px 0 0 0;">
          <a href="${APP_URL}${link}" 
             style="display: inline-block; background: linear-gradient(135deg, #FF0000, #cc0000); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-weight: 700; font-size: 13px; font-family: 'Orbitron', sans-serif; letter-spacing: 1.5px; text-transform: uppercase; border: 1px solid rgba(255, 0, 0, 0.4); box-shadow: 0 0 20px rgba(255, 0, 0, 0.25);">
            View Details →
          </a>
        </td>
      </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;600;700&family=Rajdhani:wght@300;400;500;600;700&display=swap" rel="stylesheet">
</head>
<body style="margin: 0; padding: 0; background-color: #060714; font-family: 'Rajdhani', sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #060714;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%;">
          <!-- Header -->
          <tr>
            <td style="padding: 24px 32px; text-align: center; border-bottom: 1px solid rgba(7, 107, 221, 0.3);">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                <tr>
                  <td style="vertical-align: middle; padding-right: 14px;">
                    <img src="${APP_URL}/bv-logo-email.svg" alt="BrightVerse" width="50" style="display: block; border: 0; outline: none; height: auto;">
                  </td>
                  <td style="vertical-align: middle;">
                    <h1 style="margin: 0; font-size: 24px; font-weight: 700; color: #ffffff; letter-spacing: 2px; font-family: 'Orbitron', sans-serif; text-transform: uppercase;">
                      Bright<span style="color: #076BDD;">Verse</span>
                    </h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="background: linear-gradient(180deg, #0a0e24 0%, #0d1230 100%); border-radius: 0 0 12px 12px; padding: 32px; border: 1px solid rgba(7, 107, 221, 0.15); border-top: none;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <!-- Red accent line -->
                <tr>
                  <td style="padding: 0 0 20px 0;">
                    <div style="width: 60px; height: 3px; background: linear-gradient(90deg, #FF0000, transparent); border-radius: 2px;"></div>
                  </td>
                </tr>
                <tr>
                  <td>
                    <h2 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 600; color: #f1f5f9; font-family: 'Orbitron', sans-serif; letter-spacing: 0.5px;">
                      ${title}
                    </h2>
                    <p style="margin: 0; font-size: 15px; line-height: 1.7; color: #8b94a7;">
                      ${message}
                    </p>
                  </td>
                </tr>
                ${ctaButton}
              </table>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 28px 32px; text-align: center;">
              <p style="margin: 0; font-size: 12px; color: #3d4560; line-height: 1.5;">
                You're receiving this because you have a BrightVerse account.<br>
                <a href="mailto:support@brightverse.gg" style="color: #076BDD; text-decoration: none;">Contact Support</a>
              </p>
              <p style="margin: 8px 0 0 0; font-size: 11px; color: #2a3050;">
                © ${new Date().getFullYear()} BrightVerse. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Fetch an OAuth2 access token using client credentials grant */
async function getGraphAccessToken(): Promise<string> {
  const tenantId = Deno.env.get("AZURE_TENANT_ID")!;
  const clientId = Deno.env.get("AZURE_CLIENT_ID")!;
  const clientSecret = Deno.env.get("AZURE_CLIENT_SECRET")!;

  console.log("[send-email] Requesting Azure token...");
  const tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;

  const params = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    scope: "https://graph.microsoft.com/.default",
    grant_type: "client_credentials",
  });

  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`[send-email] Azure token FAILED (${res.status}): ${errText}`);
    throw new Error(`Azure token request failed (${res.status}): ${errText}`);
  }

  console.log("[send-email] Azure token acquired");
  const data = await res.json();
  return data.access_token;
}

/** Send an email via Microsoft Graph API */
async function sendViaGraph(
  accessToken: string,
  to: string,
  subject: string,
  htmlBody: string,
) {
  const graphUrl = `https://graph.microsoft.com/v1.0/users/${FROM_EMAIL}/sendMail`;

  const mailPayload = {
    message: {
      subject,
      body: {
        contentType: "HTML",
        content: htmlBody,
      },
      toRecipients: [
        {
          emailAddress: { address: to },
        },
      ],
      replyTo: [
        {
          emailAddress: { address: REPLY_TO },
        },
      ],
    },
    saveToSentItems: false,
  };

  console.log(`[send-email] Sending via Graph to ${to}...`);
  const res = await fetch(graphUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(mailPayload),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`[send-email] Graph sendMail FAILED (${res.status}): ${errText}`);
    throw new Error(`Graph sendMail failed (${res.status}): ${errText}`);
  }
  console.log(`[send-email] Graph sendMail OK (${res.status})`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Auth check: accept service_role key OR DB trigger (identified by internal header)
    const authHeader = req.headers.get("Authorization") || "";
    const bearerToken = authHeader.replace("Bearer ", "");
    const triggerSource = req.headers.get("X-Trigger-Source");
    
    const isServiceRole = bearerToken === serviceRoleKey;
    const isDbTrigger = triggerSource === "db-notification-trigger" && !!authHeader;

    if (!isServiceRole && !isDbTrigger) {
      console.error("[send-email] AUTH REJECTED", {
        hasAuth: !!authHeader,
        triggerSource,
      });
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.log(`[send-email] Auth OK (source: ${isDbTrigger ? "db-trigger" : "service-role"})`);

    const body = await req.json();
    const { notification_id, test_to, test_subject, test_message } = body;

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let recipientEmail: string;
    let subject: string;
    let html: string;

    if (test_to) {
      recipientEmail = test_to;
      subject = test_subject || "📬 BrightVerse Test Email";
      const plainText = test_message || "This is a test email from BrightVerse.";
      html = buildEmailHtml(subject, plainText, "/tournaments");
      console.log(`[send-email] Test email mode -> ${recipientEmail}`);
    } else if (notification_id) {
      console.log(`[send-email] Looking up notification ${notification_id}...`);
      const { data: notification, error: notifError } = await supabase
        .from("notifications")
        .select("*")
        .eq("id", notification_id)
        .single();

      if (notifError || !notification) {
        console.error(`[send-email] Notification not found: ${notifError?.message}`);
        throw new Error(`Notification not found: ${notifError?.message}`);
      }

      console.log(`[send-email] Notification found: type=${notification.type}, user=${notification.user_id}`);
      const { data: { user }, error: userError } = await supabase.auth.admin.getUserById(notification.user_id);

      if (userError || !user?.email) {
        console.log(`[send-email] No email for user ${notification.user_id}: ${userError?.message || 'no email on record'}`);
        return new Response(JSON.stringify({ skipped: true, reason: "no_email" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.log(`[send-email] Recipient resolved: ${user.email}`);

      recipientEmail = user.email;
      subject = subjectMap[notification.type] || subjectMap.default;
      html = buildEmailHtml(notification.title, notification.message, notification.link);
    } else {
      return new Response(JSON.stringify({ error: "notification_id or test_to required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get Graph API token and send
    const accessToken = await getGraphAccessToken();
    await sendViaGraph(accessToken, recipientEmail, subject, html);

    console.log(`[send-email] SUCCESS - email sent to ${recipientEmail}`);

    return new Response(JSON.stringify({ sent: true, to: recipientEmail }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[send-email] FATAL ERROR:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
