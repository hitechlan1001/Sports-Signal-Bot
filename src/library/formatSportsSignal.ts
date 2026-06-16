import type { SportsSignal } from "../types/sportsSignal";

const DIAMOND_EMOJI = "💎";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function formatSportsSignalTelegram(signal: SportsSignal): string {
  const diamondLine =
    DIAMOND_EMOJI.repeat(signal.diamonds) +
    ` <b>${escapeHtml(signal.rating)} [${signal.units} Units]</b>`;

  const lines = [
    diamondLine,
    `${signal.sportEmoji} <b>${escapeHtml(signal.pick)}</b>`,
  ];

  if (signal.trends) lines.push(`📊 ${escapeHtml(signal.trends)}`);
  if (signal.gameTime) lines.push(`⏰ ${escapeHtml(signal.gameTime)}`);
  if (signal.projection) {
    lines.push(`📈 Projected: ${escapeHtml(signal.projection)}`);
  }

  return lines.join("\n");
}

export function formatSportsSignalsTelegram(signals: SportsSignal[]): string {
  return signals.map(formatSportsSignalTelegram).join("\n\n");
}
