import { google } from "googleapis";

let connectionSettings: any;

async function getAccessToken() {
  if (
    connectionSettings &&
    connectionSettings.settings.expires_at &&
    new Date(connectionSettings.settings.expires_at).getTime() > Date.now()
  ) {
    return connectionSettings.settings.access_token;
  }

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
    ? "depl " + process.env.WEB_REPL_RENEWAL
    : null;

  if (!xReplitToken) throw new Error("X_REPLIT_TOKEN not found for repl/depl");

  connectionSettings = await fetch(
    "https://" + hostname + "/api/v2/connection?include_secrets=true&connector_names=google-mail",
    {
      headers: {
        Accept: "application/json",
        X_REPLIT_TOKEN: xReplitToken,
      },
    }
  )
    .then((res) => res.json())
    .then((data) => data.items?.[0]);

  const accessToken =
    connectionSettings?.settings?.access_token ||
    connectionSettings?.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) throw new Error("Gmail not connected");
  return accessToken;
}

export async function getUncachableGmailClient() {
  const accessToken = await getAccessToken();
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: accessToken });
  return google.gmail({ version: "v1", auth: oauth2Client });
}

function makeEmailBody(to: string, subject: string, html: string): string {
  const message = [
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=utf-8",
    "",
    html,
  ].join("\n");
  return Buffer.from(message).toString("base64url");
}

export async function sendVerificationEmail(to: string, name: string, code: string): Promise<void> {
  const gmail = await getUncachableGmailClient();
  const html = `
    <div style="font-family: 'Outfit', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px;">
      <div style="background: #FF6A00; border-radius: 16px; padding: 20px 28px; margin-bottom: 28px;">
        <h1 style="color: white; margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px;">SkillServ</h1>
        <p style="color: rgba(255,255,255,0.85); margin: 4px 0 0; font-size: 14px;">Home Services Marketplace</p>
      </div>

      <h2 style="color: #111827; font-size: 22px; font-weight: 800; margin: 0 0 8px;">Hi ${name}, verify your email</h2>
      <p style="color: #6B7280; margin: 0 0 28px; font-size: 15px; line-height: 1.6;">
        Enter the code below to finish creating your SkillServ account. This code expires in <strong>10 minutes</strong>.
      </p>

      <div style="background: #F6F7C4; border: 2px solid #111827; border-radius: 16px; padding: 28px; text-align: center; margin-bottom: 28px;">
        <p style="color: #6B7280; font-size: 13px; font-weight: 600; margin: 0 0 12px; text-transform: uppercase; letter-spacing: 0.5px;">Your verification code</p>
        <div style="font-size: 44px; font-weight: 900; color: #111827; letter-spacing: 10px; font-family: monospace;">${code}</div>
      </div>

      <p style="color: #9CA3AF; font-size: 13px; margin: 0;">If you didn't request this, you can safely ignore this email.</p>

      <hr style="border: none; border-top: 1px solid #E5E7EB; margin: 28px 0;" />
      <p style="color: #D1D5DB; font-size: 12px; margin: 0; text-align: center;">© 2025 SkillServ · Home Services Marketplace</p>
    </div>
  `;

  const raw = makeEmailBody(to, "Your SkillServ verification code", html);
  await gmail.users.messages.send({ userId: "me", requestBody: { raw } });
}
