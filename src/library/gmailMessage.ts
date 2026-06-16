export function decodeB64Url(b64url: string): string {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  return Buffer.from(b64 + pad, "base64").toString("utf-8");
}

export function htmlDecode(s: string): string {
  return s
    .replace(/&nbsp;/gi, " ")
    .replace(/&ndash;/gi, "-")
    .replace(/&mdash;/gi, "-")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

export function stripTags(s: string): string {
  return s.replace(/<\/?[^>]+>/g, "");
}

export function cleanText(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

export function normalizeEmailText(input: string): string {
  const decoded = htmlDecode(input);
  const withLineBreaks = decoded
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<\/tr>/gi, "\n");
  const withoutTags = stripTags(withLineBreaks);
  return withoutTags
    .replace(/\u00A0/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/[–—]/g, "-")
    .trim();
}

export function stripQuotedEmailContent(text: string): string {
  const lines = text.split("\n");
  const kept: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^>/.test(trimmed)) break;
    if (/^-{5,}\s*(Forwarded message|Original Message)/i.test(trimmed)) break;
    if (/^On .+wrote:$/i.test(trimmed)) break;
    if (/^From:\s+/i.test(trimmed) && kept.length > 5) break;
    if (/^_{10,}$/.test(trimmed)) break;
    kept.push(line);
  }

  return kept.join("\n").trim();
}

export function extractEmailBody(msg: any): string {
  let plain = "";
  let html = "";

  const walk = (p: any) => {
    if (!p) return;
    if (p.mimeType === "text/plain" && p.body?.data) {
      plain += decodeB64Url(p.body.data);
    } else if (p.mimeType === "text/html" && p.body?.data) {
      html += decodeB64Url(p.body.data);
    }
    (p.parts || []).forEach(walk);
  };
  walk(msg?.payload);

  const raw = plain.trim() || html;
  return stripQuotedEmailContent(normalizeEmailText(raw));
}

export function extractText(msg: any): string {
  const parts: string[] = [];
  const walk = (p: any) => {
    if (!p) return;
    if (
      (p.mimeType === "text/plain" || p.mimeType === "text/html") &&
      p.body?.data
    ) {
      parts.push(decodeB64Url(p.body.data));
    }
    (p.parts || []).forEach(walk);
  };
  walk(msg?.payload);

  const subject =
    msg?.payload?.headers?.find(
      (h: any) => String(h.name).toLowerCase() === "subject"
    )?.value || "";

  return [subject, ...parts, msg?.snippet || ""].join("\n");
}

export function getMessageHeader(msg: any, name: string): string {
  const header = msg?.payload?.headers?.find(
    (h: any) => String(h.name).toLowerCase() === name.toLowerCase()
  );
  return header?.value || "";
}
