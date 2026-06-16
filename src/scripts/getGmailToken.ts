import http from "http";
import { URL } from "url";
import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

const PORT = 42813;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/oauth2callback`;
const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"];

const clientId = process.env.GMAIL_CLIENT_ID;
const clientSecret = process.env.GMAIL_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error("Set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in .env first.");
  process.exit(1);
}

const oauth2Client = new google.auth.OAuth2(
  clientId,
  clientSecret,
  REDIRECT_URI
);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: "offline",
  scope: SCOPES,
  prompt: "consent",
});

console.log("1. In Google Cloud Console, add this redirect URI to your OAuth client:");
console.log(`   ${REDIRECT_URI}`);
console.log("\n2. Open this URL in your browser and sign in:\n");
console.log(authUrl);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host}`);

    if (url.pathname !== "/oauth2callback") {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const code = url.searchParams.get("code");
    if (!code) {
      res.writeHead(400);
      res.end("Missing authorization code");
      return;
    }

    const { tokens } = await oauth2Client.getToken(code);

    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<h1>Success</h1><p>Check your terminal for the new refresh token.</p>");

    console.log("\n3. Put this in your .env as GMAIL_REFRESH_TOKEN:\n");
    console.log(tokens.refresh_token || "(no refresh token returned — revoke app access and run again)");
    server.close();
    process.exit(0);
  } catch (err) {
    console.error("OAuth failed:", err);
    res.writeHead(500);
    res.end("OAuth failed — see terminal");
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\nWaiting for callback on ${REDIRECT_URI} ...`);
});
