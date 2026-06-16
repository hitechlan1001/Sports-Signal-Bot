import {
  parseSportsSignal,
  parseSportsSignals,
  isSportsSignalEmail,
} from "../library/parseSportsSignal";
import { formatSportsSignalTelegram, formatSportsSignalsTelegram } from "../library/formatSportsSignal";

const samples = [
  {
    name: "ML baseball",
    text: `💎💎💎 TRIPLE DIAMOND [3 Units]
⚾ 901 Marlins ML (+145)
📊 49–0 System Trends
⏰ 6:40 PM EST
📈 Projected: 6–2`,
  },
  {
    name: "Over total baseball",
    text: `💎💎💎 TRIPLE DIAMOND [3 Units]
⚾ 911 Yankees Over 8.5 (-110)
📊 47—0 System Trends
⏰ 1:37 PM EST
📈 Projected: 13`,
  },
  {
    name: "ML hockey",
    text: `💎💎💎 TRIPLE DIAMOND [3 Units]
🏒 21 Hurricanes ML (-115)
📊 33–0 System Trends
⏰ 8:00 PM EST
📈 Projected: 5–2`,
  },
];

for (const sample of samples) {
  const signal = parseSportsSignal(sample.text);
  console.log(`\n=== ${sample.name} ===`);
  console.log(JSON.stringify(signal, null, 2));
  if (signal) {
    console.log("---");
    console.log(formatSportsSignalTelegram(signal));
  }
}

const multiSignal = `💎💎💎 TRIPLE DIAMOND [3 Units]
🏒 21 Hurricanes ML (-115)
📊 33–0 System Trends
⏰ 8:00 PM EST
📈 Projected: 5–2

💎💎💎 TRIPLE DIAMOND [3 Units]
🏒 21 Hurricanes ML (-115)
📊 33–0 System Trends
⏰ 8:00 PM EST
📈 Projected: 5–2

💎💎💎 TRIPLE DIAMOND [3 Units]
⚾ 901 Marlins ML (+145)
📊 49–0 System Trends
⏰ 6:40 PM EST
📈 Projected: 6–2

Your Friends @ Stilch.com
info@stilch.com`;

console.log("\n=== Multi-signal email (should be 3) ===");
const multi = parseSportsSignals(multiSignal);
console.log(`Found ${multi.length} signals`);
multi.forEach((s, i) => {
  console.log(`\n--- Signal ${i + 1}: ${s.pick} ---`);
  console.log(formatSportsSignalTelegram(s));
});
console.log("\n=== Combined Telegram message ===");
console.log(formatSportsSignalsTelegram(multi));

const vasylEmail = `Hey Vasyl!

Tough weekend—watching 5 rare systems fail was a painful and very unusual stretch.

💎💎 DOUBLE DIAMOND  [2 Units]
🏒 1 Ducks ML (+140)
📊 20–0 System Trends
⏰ 9:30 PM EST
📈 Projected: 4–2

💎💎 DOUBLE DIAMOND [2 Units]
🏒 79 Flyers Over 5.5 (+105)
📊 23–0 System Trends
⏰ 7:00 PM EST
📈 Projected: 113–98

💎💎 DOUBLE DIAMOND [2 Units]
🏀 552 Knicks Under 214 (-120)
📊 26–0 System Trends
⏰ 8:00 PM EST
📈 Projected: 205

💎💎 DOUBLE DIAMOND [2 Units]
⚾ 959 Padres ML  (-145)
📊 25–0 System Trends
⏰ 2:20 PM EST
📈 Projected: 15

💎💎 DOUBLE DIAMOND [2 Units]
⚾ 970 Angels Under 7.5  (-110)
📊 22–0 System Trends
⏰ 9:38 PM EST
📈 Projected: 5

🏆 PERFECT WEEK STARTS NOW`;

console.log("\n=== Vasyl email (should be 5 signals, 1 message) ===");
const vasyl = parseSportsSignals(vasylEmail);
console.log(`Found ${vasyl.length} signals`);
console.log(formatSportsSignalsTelegram(vasyl));

const html = `<div>💎💎💎 <strong>TRIPLE DIAMOND [3 Units]</strong><br>⚾ <strong>911 Yankees Over 8.5 (-110)</strong><br>📊 47&ndash;0 System Trends<br>⏰ 1:37 PM EST<br>📈 Projected: 13</div>`;
console.log("\n=== HTML over total ===");
console.log(JSON.stringify(parseSportsSignal(html), null, 2));

const generalEmail = `Hi, just checking in about your account. Let us know if you need help.`;
console.log("\n=== General email (should be null) ===");
console.log("isSportsSignalEmail:", isSportsSignalEmail(generalEmail));
console.log(JSON.stringify(parseSportsSignal(generalEmail), null, 2));

const partialEmail = `💎 TRIPLE DIAMOND [1 Unit]\nSome other text without trends.`;
console.log("\n=== Missing System Trends (should be null) ===");
console.log("isSportsSignalEmail:", isSportsSignalEmail(partialEmail));
console.log(JSON.stringify(parseSportsSignal(partialEmail), null, 2));

const keywordsOnly = `💎💎💎 TRIPLE DIAMOND [2 Units]
⚾ Custom pick line here
📊 10-0 System Trends`;
console.log("\n=== Keywords only, any pick format (should parse) ===");
console.log(JSON.stringify(parseSportsSignal(keywordsOnly), null, 2));
