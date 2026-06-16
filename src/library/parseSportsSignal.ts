import { normalizeEmailText } from "./gmailMessage";
import type { SportsSignal } from "../types/sportsSignal";

const DIAMOND_EMOJI = "💎";
const SPORT_EMOJIS = /^(⚾|🏀|🏈|🏒|⚽|🎾|🏐|🥊|⛳)/u;

const RATING_RE =
  /((?:SINGLE|DOUBLE|TRIPLE|QUAD)\s+DIAMOND)\s*\[(\d+)\s*Units?\]/i;
const TRENDS_RE = /(\d+-\d+)\s+System\s+Trends/i;
const TIME_RE =
  /(\d{1,2}:\d{2}\s*(?:AM|PM)\s*(?:EST|EDT|ET|CST|CDT|CT|PST|PDT|PT))/i;
const PROJECTION_RE = /Projected:\s*(\d+(?:-\d+)?)/i;

/** Only filter: all signal blocks contain DIAMOND, System Trends, and Unit(s). */
export function isSportsSignalEmail(rawInput: string): boolean {
  const text = normalizeEmailText(rawInput);
  return (
    /diamond/i.test(text) &&
    /system\s+trends/i.test(text) &&
    /units?/i.test(text)
  );
}

interface PickMatch {
  rotation: string;
  team: string;
  betType: string;
  odds: string;
  pick: string;
}

function matchPick(content: string): PickMatch | null {
  const totalMatch = content.match(
    /(\d{1,4})\s+(.+?)\s+(Over|Under)\s+(\d+(?:\.\d+)?)\s*\(([+-]?\d+(?:\.\d+)?)\)/i
  );
  if (totalMatch) {
    const [, rotation, team, betType, line, odds] = totalMatch;
    const trimmedTeam = team.trim();
    return {
      rotation,
      team: trimmedTeam,
      betType: betType.toUpperCase(),
      odds,
      pick: `${rotation} ${trimmedTeam} ${betType} ${line} (${odds})`,
    };
  }

  const standardMatch = content.match(
    /(\d{1,4})\s+(.+?)\s+(ML|Spread|O\/U|TT)\s*\(([+-]?\d+(?:\.\d+)?)\)/i
  );
  if (standardMatch) {
    const [, rotation, team, betType, odds] = standardMatch;
    const trimmedTeam = team.trim();
    return {
      rotation,
      team: trimmedTeam,
      betType: betType.toUpperCase(),
      odds,
      pick: `${rotation} ${trimmedTeam} ${betType} (${odds})`,
    };
  }

  return null;
}

function diamondCountFromRating(rating: string): number {
  const word = rating.split(/\s+/)[0]?.toUpperCase();
  const map: Record<string, number> = {
    SINGLE: 1,
    DOUBLE: 2,
    TRIPLE: 3,
    QUAD: 4,
  };
  return map[word] ?? 1;
}

function countLeadingDiamonds(line: string): number {
  let count = 0;
  for (const ch of line) {
    if (ch === DIAMOND_EMOJI) count++;
    else break;
  }
  return count;
}

function stripLeadingEmoji(line: string): string {
  return line.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+/u, "").trim();
}

function isNewSignalBlock(line: string): boolean {
  const content = stripLeadingEmoji(line);
  return countLeadingDiamonds(line) > 0 || RATING_RE.test(content);
}

function splitIntoSignalBlocks(text: string): string[] {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const blocks: string[][] = [];
  let current: string[] = [];

  for (const line of lines) {
    if (isNewSignalBlock(line)) {
      if (current.length > 0) blocks.push(current);
      current = [line];
    } else if (current.length > 0) {
      current.push(line);
    }
  }

  if (current.length > 0) blocks.push(current);

  return blocks.map((b) => b.join("\n"));
}

function parseSignalBlock(blockText: string): SportsSignal | null {
  if (!isSportsSignalEmail(blockText)) return null;

  const lines = blockText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let diamonds = 0;
  let rating = "";
  let units = 0;
  let sportEmoji = "⚾";
  let pick = "";
  let rotation: string | undefined;
  let team: string | undefined;
  let betType: string | undefined;
  let odds: string | undefined;
  let trends: string | undefined;
  let gameTime: string | undefined;
  let projection: string | undefined;

  for (const line of lines) {
    const content = stripLeadingEmoji(line);
    const diamondPrefix = countLeadingDiamonds(line);

    if (diamondPrefix > 0 || RATING_RE.test(content)) {
      const m = content.match(RATING_RE);
      if (m) {
        rating = m[1].toUpperCase();
        units = Number(m[2]);
        diamonds = diamondPrefix || diamondCountFromRating(rating);
      }
      continue;
    }

    const pickMatch = matchPick(content);
    if (SPORT_EMOJIS.test(line)) {
      const emojiMatch = line.match(SPORT_EMOJIS);
      if (emojiMatch) sportEmoji = emojiMatch[1];

      if (pickMatch) {
        rotation = pickMatch.rotation;
        team = pickMatch.team;
        betType = pickMatch.betType;
        odds = pickMatch.odds;
        pick = pickMatch.pick;
      } else if (content) {
        pick = content;
      }
      continue;
    }

    if (pickMatch) {
      rotation = pickMatch.rotation;
      team = pickMatch.team;
      betType = pickMatch.betType;
      odds = pickMatch.odds;
      pick = pickMatch.pick;
      continue;
    }

    if (TRENDS_RE.test(content)) {
      trends = content.match(TRENDS_RE)?.[0];
      continue;
    }

    if (TIME_RE.test(content)) {
      gameTime = content.match(TIME_RE)?.[1];
      continue;
    }

    if (PROJECTION_RE.test(content)) {
      projection = content.match(PROJECTION_RE)?.[1];
    }
  }

  const ratingMatch = blockText.match(RATING_RE);
  if (ratingMatch && !rating) {
    rating = ratingMatch[1].toUpperCase();
    units = Number(ratingMatch[2]);
    diamonds = diamonds || diamondCountFromRating(rating);
  }

  const pickMatch = matchPick(blockText);
  if (pickMatch && !pick) {
    rotation = pickMatch.rotation;
    team = pickMatch.team;
    betType = pickMatch.betType;
    odds = pickMatch.odds;
    pick = pickMatch.pick;
  }

  if (!trends) trends = blockText.match(TRENDS_RE)?.[0];
  if (!gameTime) gameTime = blockText.match(TIME_RE)?.[1];
  if (!projection) projection = blockText.match(PROJECTION_RE)?.[1];

  if (!pick) {
    for (const line of lines) {
      if (SPORT_EMOJIS.test(line)) {
        pick = stripLeadingEmoji(line);
        break;
      }
    }
  }

  if (!rating) rating = "SIGNAL";
  if (!units) units = diamonds || 1;
  if (!diamonds) diamonds = diamondCountFromRating(rating);
  if (!pick) pick = rating;

  return {
    diamonds,
    rating,
    units,
    sportEmoji,
    pick,
    rotation,
    team,
    betType,
    odds,
    trends,
    gameTime,
    projection,
  };
}

export function parseSportsSignals(rawInput: string): SportsSignal[] {
  const text = normalizeEmailText(rawInput);
  if (!isSportsSignalEmail(text)) return [];

  const seen = new Set<string>();

  return splitIntoSignalBlocks(text)
    .map((block) => parseSignalBlock(block))
    .filter((s): s is SportsSignal => {
      if (!s) return false;
      const key = `${s.pick}|${s.gameTime}|${s.rating}|${s.trends}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function parseSportsSignal(rawInput: string): SportsSignal | null {
  const signals = parseSportsSignals(rawInput);
  return signals[0] ?? null;
}
