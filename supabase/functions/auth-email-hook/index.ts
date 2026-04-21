import { Webhook } from "npm:standardwebhooks@1.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-trigger-source",
};

const FROM_EMAIL = "noreply@brightverse.gg";
const REPLY_TO = "support@brightverse.gg";
const APP_URL = "https://brightverse-staging.proudlionstudios.com";

// Auth email type → subject & CTA text
const emailConfig: Record<string, { subject: string; ctaText: string; heading: string }> = {
  signup: {
    subject: "✅ Confirm Your Email",
    ctaText: "Verify Email",
    heading: "Verify Your Email",
  },
  magiclink: {
    subject: "🔗 Your Sign-In Link",
    ctaText: "Sign In",
    heading: "Sign In to BrightVerse",
  },
  recovery: {
    subject: "🔑 Reset Your Password",
    ctaText: "Reset Password",
    heading: "Reset Your Password",
  },
  email_change: {
    subject: "📧 Confirm Email Change",
    ctaText: "Confirm Change",
    heading: "Confirm Your Email Change",
  },
  invite: {
    subject: "🎮 You're Invited to BrightVerse!",
    ctaText: "Accept Invitation",
    heading: "You've Been Invited",
  },
  reauthentication: {
    subject: "🔐 Verify Your Identity",
    ctaText: "Verify",
    heading: "Identity Verification",
  },
};

const messageMap: Record<string, string> = {
  signup: "Thanks for joining BrightVerse! Please verify your email address to get started.",
  magiclink: "Click the button below to securely sign in to your BrightVerse account.",
  recovery: "We received a request to reset your password. Click the button below to set a new one.",
  email_change: "You've requested to change your email address. Please confirm the change by clicking below.",
  invite: "You've been invited to join BrightVerse — the competitive gaming platform. Click below to accept.",
  reauthentication: "For security, please verify your identity using the code below.",
};

function buildAuthEmailHtml(
  type: string,
  confirmationUrl: string,
  token?: string,
): string {
  const config = emailConfig[type] || emailConfig.magiclink;
  const message = messageMap[type] || "Click the button below to continue.";

  // For reauthentication, show OTP code instead of a button
  const ctaSection = type === "reauthentication" && token
    ? `<tr>
        <td style="padding: 28px 0 0 0; text-align: center;">
          <div style="display: inline-block; background: rgba(7, 107, 221, 0.15); border: 1px solid rgba(7, 107, 221, 0.3); border-radius: 8px; padding: 16px 32px;">
            <span style="font-family: 'Orbitron', monospace; font-size: 28px; font-weight: 700; color: #ffffff; letter-spacing: 6px;">${token}</span>
          </div>
          <p style="margin: 12px 0 0 0; font-size: 13px; color: #3d4560;">Enter this code to verify your identity</p>
        </td>
      </tr>`
    : `<tr>
        <td style="padding: 28px 0 0 0;">
          <a href="${confirmationUrl}" 
             style="display: inline-block; background: linear-gradient(135deg, #FF0000, #cc0000); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-weight: 700; font-size: 13px; font-family: 'Orbitron', sans-serif; letter-spacing: 1.5px; text-transform: uppercase; border: 1px solid rgba(255, 0, 0, 0.4); box-shadow: 0 0 20px rgba(255, 0, 0, 0.25);">
            ${config.ctaText} →
          </a>
        </td>
      </tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${config.heading}</title>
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
                      ${config.heading}
                    </h2>
                    <p style="margin: 0; font-size: 15px; line-height: 1.7; color: #8b94a7;">
                      ${message}
                    </p>
                  </td>
                </tr>
                ${ctaSection}
                <!-- Expiry note -->
                <tr>
                  <td style="padding: 24px 0 0 0;">
                    <p style="margin: 0; font-size: 13px; color: #3d4560; line-height: 1.5;">
                      This link will expire in 24 hours. If you didn't request this, you can safely ignore this email.
                    </p>
                  </td>
                </tr>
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
    throw new Error(`Azure token request failed (${res.status}): ${errText}`);
  }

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
      body: { contentType: "HTML", content: htmlBody },
      toRecipients: [{ emailAddress: { address: to } }],
      replyTo: [{ emailAddress: { address: REPLY_TO } }],
    },
    saveToSentItems: false,
  };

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
    throw new Error(`Graph sendMail failed (${res.status}): ${errText}`);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify the webhook signature from Pls/Supabase
    const WEBHOOK_SECRET = Deno.env.get("PLS_API_KEY");
    if (!WEBHOOK_SECRET) {
      console.error("[auth-email-hook] PLS_API_KEY not set");
      return new Response(JSON.stringify({ error: "Server misconfigured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload = await req.text();
    const headers_obj = Object.fromEntries(req.headers);

    let event: any;
    try {
      const wh = new Webhook(WEBHOOK_SECRET);
      event = wh.verify(payload, headers_obj);
    } catch (err) {
      console.error("[auth-email-hook] Webhook verification failed:", err);
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("[auth-email-hook] Event received:", JSON.stringify({
      type: event.type,
      email: event.user?.email,
    }));

    // Extract fields from the webhook payload
    const emailType = event.type || "magiclink";
    const recipientEmail = event.user?.email;
    const confirmationUrl = event.confirmation_url || event.action_link || "";
    const token = event.token || event.token_hash || "";

    if (!recipientEmail) {
      console.error("[auth-email-hook] No recipient email in payload");
      return new Response(JSON.stringify({ error: "No recipient email" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build and send email
    const config = emailConfig[emailType] || emailConfig.magiclink;
    const html = buildAuthEmailHtml(emailType, confirmationUrl, token);

    const accessToken = await getGraphAccessToken();
    await sendViaGraph(accessToken, recipientEmail, config.subject, html);

    console.log(`[auth-email-hook] SUCCESS - ${emailType} email sent to ${recipientEmail}`);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[auth-email-hook] FATAL ERROR:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
