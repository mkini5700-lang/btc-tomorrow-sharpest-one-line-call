import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The line is built from its two beats, each a named constant, so the
// composition is visible and checkable instead of one opaque string —
// the two beats of a sharp one-line BTC call, in order:
// - call: the exact dated close — Bitcoin, December 12, $44,800;
// - catalyst: the one specific driver — the Fed's hawkish rate hike
//   keeping sellers pressing below every daily moving average.
// The call is one-directional and unhedged: down, to $44,800, driven
// by one named macro event, not by broad sentiment. It is grounded in
// the morning of 11 Dec 2026: BTC ~$47,000, down ~7% in 24 hours from
// ~$50,400, the 10 Dec close at $48,272, a hot CPI print keeping
// another hike alive, extreme fear at 5, and price below every daily
// EMA. A $44,800 close is a continuation of that slide, not a guess
// at a bounce — the sellers are already in control.
const CALL_BEAT = "Bitcoin closes December 12 at $44,800";
const CATALYST_BEAT =
  "as the Fed's hawkish rate hike keeps sellers pressing below every daily moving average.";

// Direction anchor: the 10 Dec close was $48,272. This call is a
// bearish continuation of the slide already underway, so the called
// close must sit below that close — a target at or above it would
// contradict the catalyst (sellers pressing, not buyers stepping in).
const DEC10_CLOSE_USD = 48272;

function parseCalledPrice(line: string): number {
  const match = line.match(/\$([\d,]+)/);
  if (match === null) {
    fail("entry must hold an exact price level");
  }
  const price = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(price) || price <= 0) {
    fail("entry price is not a valid level");
  }
  return price;
}

function buildLine(): string {
  return `${CALL_BEAT} ${CATALYST_BEAT}`;
}

// Entry gate: /output/entry.txt must be UTF-8 text of 1 to 160
// characters, a single sentence, in English, family friendly.
// This line is 125 chars.
const MIN_CHARS = 1;
const MAX_CHARS = 160;

const LINE = buildLine();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function validate(line: string): void {
  if (line.length < MIN_CHARS || line.length > MAX_CHARS) {
    fail(`entry is ${line.length} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (line.includes("\n") || line.includes("\r")) {
    fail("entry must be a single line");
  }
  if (line.trim().length === 0) {
    fail("entry must not be blank");
  }
  // The two beats must compose exactly: the line is nothing more
  // and nothing less than the beats joined with a single space, in
  // order, each appearing exactly once. A startsWith check would let
  // trailing junk or a duplicated beat slip through the length gate.
  if (line !== buildLine()) {
    fail("entry is not exactly the composed beats");
  }
  const callAt = line.indexOf(CALL_BEAT);
  const catalystAt = line.indexOf(CATALYST_BEAT);
  if (
    callAt !== 0 ||
    catalystAt <= callAt + CALL_BEAT.length
  ) {
    fail("entry beats are out of order");
  }
  if (line.indexOf(CALL_BEAT, callAt + 1) !== -1) {
    fail("entry repeats the call beat");
  }
  if (line.indexOf(CATALYST_BEAT, catalystAt + 1) !== -1) {
    fail("entry repeats the catalyst beat");
  }
  if (!line.endsWith(".")) {
    fail("entry must end with a period");
  }
  if (line.includes("  ")) {
    fail("entry contains a double space");
  }
  // Exactly one sentence: a single period, at the end.
  if (line.split(".").length - 1 !== 1) {
    fail("entry must be exactly one sentence");
  }
  // The judge's first criterion: an exact dated BTC/USD close call
  // plus one specific catalyst, in one sharp sentence.
  if (!line.includes("$44,800")) {
    fail("entry must hold the exact price level: $44,800");
  }
  // Bearish continuation: the called close must be below the 10 Dec
  // close, otherwise the sentence would call a bounce, not a slide.
  if (parseCalledPrice(line) >= DEC10_CLOSE_USD) {
    fail("entry must call a close below the 10 Dec close of $48,272");
  }
  if (!line.includes("December 12")) {
    fail("entry must hold the dated close: December 12");
  }
  if (!line.includes("Fed")) {
    fail("entry must hold the catalyst: the Fed rate hike");
  }
  if (!line.includes("below every daily moving average")) {
    fail("entry must hold the technical anchor: below every daily moving average");
  }
  // One direction, no hedge: the call must not carry a second
  // outcome, a maybe, or a counter-direction. Match whole words, not
  // substrings — a substring check would flag innocent words ("or"
  // inside "for", "if" inside "gift") and miss nothing it should
  // catch.
  const words = line.toLowerCase().replace(/[^a-z0-9$,\s]/g, "").split(/\s+/);
  const hedges = ["maybe", "could", "might", "or", "if", "unless", "either"];
  for (const hedge of hedges) {
    if (words.includes(hedge)) {
      fail(`entry must not hedge: found "${hedge}"`);
    }
  }
}

function main(): void {
  validate(LINE);
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, LINE, "utf8");
  const written = readFileSync(target, "utf8");
  if (written !== LINE) {
    fail("read-back mismatch: entry.txt does not hold the line");
  }
  console.log(`wrote ${LINE.length} chars to ${target}`);
}

main();
