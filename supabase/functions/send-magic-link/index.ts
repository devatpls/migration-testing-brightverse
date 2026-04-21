import { createClient } from "npm:@supabase/supabase-js@2.95.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const FROM_EMAIL = "noreply@brightverse.gg";
const REPLY_TO = "support@brightverse.gg";
const APP_URL = "https://brightverse-staging.proudlionstudios.com";

function buildMagicLinkEmailHtml(confirmationUrl: string, isNewUser: boolean): string {
  const heading = isNewUser ? "Welcome to BrightVerse!" : "Sign In to BrightVerse";
  const message = isNewUser
    ? "Thanks for joining BrightVerse! Click the button below to verify your email and get started."
    : "Click the button below to securely sign in to your BrightVerse account.";
  const ctaText = isNewUser ? "Verify & Sign In" : "Sign In";
  const subject = isNewUser ? "✅ Welcome to BrightVerse!" : "🔗 Your Sign-In Link";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${heading}</title>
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
                      ${heading}
                    </h2>
                    <p style="margin: 0; font-size: 15px; line-height: 1.7; color: #8b94a7;">
                      ${message}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 28px 0 0 0;">
                    <a href="${confirmationUrl}" 
                       style="display: inline-block; background: linear-gradient(135deg, #FF0000, #cc0000); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-weight: 700; font-size: 13px; font-family: 'Orbitron', sans-serif; letter-spacing: 1.5px; text-transform: uppercase; border: 1px solid rgba(255, 0, 0, 0.4); box-shadow: 0 0 20px rgba(255, 0, 0, 0.25);">
                      ${ctaText} →
                    </a>
                  </td>
                </tr>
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
    const { email, redirectTo } = await req.json();

    if (!email || typeof email !== "string") {
      return new Response(JSON.stringify({ error: "Email is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const finalRedirectTo = redirectTo || `${APP_URL}/tournaments`;

    let actionLink: string;
    let isNewUser = false;

    // Try magiclink first (existing user)
    const { data: mlData, error: mlError } = await supabase.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: { redirectTo: finalRedirectTo },
    });

    if (mlError) {
      // User doesn't exist → fall back to signup
      console.log(`[send-magic-link] magiclink failed (${mlError.message}), trying signup`);
      isNewUser = true;
      const { data: signupData, error: signupError } = await supabase.auth.admin.generateLink({
        type: "signup",
        email,
        password: crypto.randomUUID(),
        options: { redirectTo: finalRedirectTo },
      });

      if (signupError) throw new Error(`generateLink (signup) failed: ${signupError.message}`);
      actionLink = signupData.properties.action_link;
    } else {
      actionLink = mlData.properties.action_link;
    }

    console.log(`[send-magic-link] Generated ${isNewUser ? "signup" : "magiclink"} for ${email}`);

    // Build and send branded email via Microsoft Graph
    const html = buildMagicLinkEmailHtml(actionLink, isNewUser);
    const subject = isNewUser ? "✅ Welcome to BrightVerse!" : "🔗 Your Sign-In Link";

    const accessToken = await getGraphAccessToken();
    await sendViaGraph(accessToken, email, subject, html);

    console.log(`[send-magic-link] Email sent to ${email}`);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[send-magic-link] ERROR:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
