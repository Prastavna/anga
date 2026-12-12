/**
 * Chart core benchmark.
 *
 * Uses fixed formulas, not random data, so runs are comparable. Run with:
 *   vpx ./scripts/bench-chart.ts
 * Add `--check` to fail when a stage exceeds its budget. The budgets are
 * generous: they catch accidental quadratic work, not small machine noise.
 */
import {
  TradeAggregator,
  aggregateTrades,
  bollinger,
  decimateValues,
  lttb,
  normalizeCandles,
  sma,
  type Candle,
  type Trade,
} from "../src/web/chart/core/index.ts";

const BAR_COUNT = 100_000;
const TRADE_COUNT = 150_000;

function candles(count: number): Candle[] {
  const start = Date.UTC(2026, 0, 5) / 1000;
  const out: Candle[] = [];
  let close = 100;
  for (let index = 0; index < count; index += 1) {
    const open = close;
    close = Math.max(1, open + Math.sin(index / 7) * 0.4 + Math.cos(index / 3) * 0.2);
    out.push({
      time: start + index * 60,
      open,
      high: Math.max(open, close) + 0.3,
      low: Math.min(open, close) - 0.3,
      close,
      volume: 1000 + (index % 97),
    });
  }
  return out;
}

function trades(count: number): Trade[] {
  const start = Date.UTC(2026, 0, 5) / 1000;
  const out: Trade[] = [];
  for (let index = 0; index < count; index += 1) {
    out.push({
      time: start + Math.floor(index / 5) * 10,
      price: 100 + Math.sin(index / 11) * 2,
      size: 0.1 + (index % 13) * 0.05,
    });
  }
  return out;
}

interface Stage {
  name: string;
  budget: number;
  run(): unknown;
}

const bars = candles(BAR_COUNT);
const values = bars.map((bar) => bar.close);
const tape = trades(TRADE_COUNT);

const stages: Stage[] = [
  {
    name: `aggregate ${TRADE_COUNT} trades`,
    budget: 600,
    run: () => aggregateTrades(tape, { interval: 60 }),
  },
  {
    name: `stream ${TRADE_COUNT} trades`,
    budget: 600,
    run: () => {
      const aggregator = new TradeAggregator({ interval: 60 });
      aggregator.pushMany(tape);
      return aggregator.bars();
    },
  },
  { name: `normalize ${BAR_COUNT} candles`, budget: 300, run: () => normalizeCandles(bars) },
  {
    name: `LTTB ${BAR_COUNT} to 2000`,
    budget: 300,
    run: () =>
      lttb(
        Array.from({ length: BAR_COUNT }, (_, index) => ({ x: index, y: values[index] })),
        2000,
      ),
  },
  {
    name: `decimate ${BAR_COUNT} values`,
    budget: 300,
    run: () => decimateValues(values, 2000),
  },
  { name: `SMA 20 over ${BAR_COUNT}`, budget: 300, run: () => sma(values, 20) },
  { name: `Bollinger 20 over ${BAR_COUNT}`, budget: 600, run: () => bollinger(values, 20, 2) },
];

const check = process.argv.includes("--check");
let failed = false;

for (const stage of stages) {
  const started = performance.now();
  stage.run();
  const elapsed = performance.now() - started;
  const over = elapsed > stage.budget;
  if (over) failed = true;
  console.log(
    `${over ? "OVER " : "ok   "} ${stage.name.padEnd(34)} ${elapsed.toFixed(1).padStart(8)} ms (budget ${stage.budget})`,
  );
}

if (check && failed) {
  process.exitCode = 1;
}
