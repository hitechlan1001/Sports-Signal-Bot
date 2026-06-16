import fs from "fs";
import path from "path";
import { gmailAuthFromEnv } from "./googleAuth";
import { extractEmailBody, getMessageHeader } from "./gmailMessage";
import { isSportsSignalEmail, parseSportsSignals } from "./parseSportsSignal";
import type { SportsSignal } from "../types/sportsSignal";

export interface FetchedSportsSignal {
  messageId: string;
  receivedAt: Date;
  subject: string;
  signals: SportsSignal[];
}

const DEFAULT_STORE = path.join(process.cwd(), "data", "processed-message-ids.json");

function loadProcessedIds(storePath: string): Set<string> {
  try {
    const raw = fs.readFileSync(storePath, "utf-8");
    const ids = JSON.parse(raw) as string[];
    return new Set(ids);
  } catch {
    return new Set();
  }
}

function saveProcessedIds(storePath: string, ids: Set<string>): void {
  const dir = path.dirname(storePath);
  fs.mkdirSync(dir, { recursive: true });
  const list = [...ids].slice(-500);
  fs.writeFileSync(storePath, JSON.stringify(list, null, 2), "utf-8");
}

export async function fetchNewSportsSignals(options: {
  gmailQuery: string;
  storePath?: string;
  maxResults?: number;
}): Promise<FetchedSportsSignal[]> {
  const gmail = gmailAuthFromEnv();
  const storePath = options.storePath ?? DEFAULT_STORE;
  const processed = loadProcessedIds(storePath);
  const results: FetchedSportsSignal[] = [];

  const list = await gmail.users.messages.list({
    userId: "me",
    q: options.gmailQuery,
    maxResults: options.maxResults ?? 10,
  });

  for (const item of list.data.messages ?? []) {
    const messageId = item.id!;
    if (processed.has(messageId)) continue;

    const msg = await gmail.users.messages.get({
      userId: "me",
      id: messageId,
      format: "full",
    });

    const body = extractEmailBody(msg.data);
    if (!isSportsSignalEmail(body)) {
      console.warn(`Skipping message ${messageId}: missing signal keywords`);
      processed.add(messageId);
      continue;
    }

    const signals = parseSportsSignals(body);
    if (signals.length === 0) continue;

    const internalDate = Number(msg.data.internalDate || "0");
    results.push({
      messageId,
      receivedAt: new Date(internalDate),
      subject: getMessageHeader(msg.data, "subject"),
      signals,
    });
    processed.add(messageId);
  }

  if (results.length > 0 || (list.data.messages?.length ?? 0) > 0) {
    saveProcessedIds(storePath, processed);
  }

  return results.sort(
    (a, b) => a.receivedAt.getTime() - b.receivedAt.getTime()
  );
}

export async function markAllCurrentAsProcessed(gmailQuery: string): Promise<void> {
  const gmail = gmailAuthFromEnv();
  const storePath = DEFAULT_STORE;
  const processed = loadProcessedIds(storePath);

  const list = await gmail.users.messages.list({
    userId: "me",
    q: gmailQuery,
    maxResults: 50,
  });

  for (const item of list.data.messages ?? []) {
    processed.add(item.id!);
  }

  saveProcessedIds(storePath, processed);
  console.log(`Marked ${processed.size} message(s) as processed`);
}
