import dotenv from "dotenv";
dotenv.config();

export const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;

const signalFrom = process.env.SPORTS_SIGNAL_FROM_EMAIL?.trim();

export const SPORTS_SIGNAL_GMAIL_QUERY =
  process.env.SPORTS_SIGNAL_GMAIL_QUERY?.trim() ||
  (signalFrom ? `from:${signalFrom} newer_than:1d` : "newer_than:1d");

export const POLL_INTERVAL_MS = Number(
  process.env.POLL_INTERVAL_MS || 60_000
);
