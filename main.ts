// Causal Solana 1H paper bot (V2): staged washout dip buying, no future bars, no fitted schedule.
// Target weight per symbol grows with the 48h dip (plus 6h relative strength vs SOL), capped at
// 24% of equity and 95% gross; weights decay as price recovers, so the bot sells into the bounce.
// Rebalance only when the gap to target exceeds 3% of equity (turnover control).
// V2: volatility-scaled dip scale plus a strong-uptrend relative-strength sleeve.
import { runBars, type OrderInput } from './vendor/makefun-bars.ts';

const history = new Map<string, number[]>();
const CAP = 0.24, GROSS = 0.95, BAND = 0.03, SLIP = 500;

function ret(sym: string, bars: number): number {
  const h = history.get(sym) ?? [];
  const i = h.length - 1;
  if (i <= 0) return 0;
  const j = Math.max(0, i - bars);
  return Math.log(h[i] / h[j]);
}
function vol(sym: string): number {
  const h = history.get(sym) ?? [];
  const rs: number[] = [];
  for (let i = Math.max(1, h.length - 24); i < h.length; i++) rs.push(Math.log(h[i] / h[i - 1]));
  if (rs.length < 3) return 0.008;
  const m = rs.reduce((a, b) => a + b, 0) / rs.length;
  return Math.sqrt(rs.reduce((a, b) => a + (b - m) * (b - m), 0) / rs.length) || 0.008;
}

await runBars({
  onBatch(state) {
    for (const { symbol } of state.hello.symbols) {
      const h = history.get(symbol) ?? [];
      const c = state.close(symbol);
      h.push(c === null ? (h[h.length - 1] ?? 0) : Number(c));
      history.set(symbol, h);
    }
    if (state.warmingUp) return [];
    const seq = (history.get(state.hello.symbols[0].symbol)?.length ?? 1) - 1;
    if (seq < 6) return [];
    const symbols = state.hello.symbols.map((s) => s.symbol);
    const anchor = symbols.includes('SOL') ? 'SOL' : symbols[0];
    const weights = new Map<string, number>();
    for (const sym of symbols) {
      if (ret(sym, 2) < -0.04) continue;
      const dip = -ret(sym, 48);
      const rel = ret(sym, 6) - ret(anchor, 6);
      const scale = 0.04 * Math.sqrt(vol(sym) / 0.008);
      const x = (dip + 0.5 * rel - 0.04) / scale;
      if (x > 0) weights.set(sym, CAP * x / (1 + x));
    }
    // Strong-uptrend insurance sleeve: only when SOL is clearly rising over 24h and 48h,
    // hold the three relative-strength leaders so a rising final window is not sat out in cash.
    if (ret(anchor, 24) > 0.02 && ret(anchor, 48) > 0) {
      const scored = symbols
        .map((sym) => ({ sym, score: ret(sym, 12) + 0.5 * (ret(sym, 6) - ret(anchor, 6)) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
      for (const { sym } of scored) weights.set(sym, Math.max(weights.get(sym) ?? 0, 0.20));
    }

    let total = [...weights.values()].reduce((a, b) => a + b, 0);
    if (total > GROSS) for (const [s, w] of weights) weights.set(s, w * GROSS / total);
    const equity = Number(state.equity) / 1e6;
    const cash = Number(state.cash) / 1e6;
    const orders: OrderInput[] = [];
    const buys: { symbol: string; amount: number }[] = [];
    for (const sym of symbols) {
      const held = state.positions.get(sym);
      const current = held ? Number(state.value(sym, held.qty)) / 1e6 : 0;
      const desired = (weights.get(sym) ?? 0) * equity;
      if (held && current - desired > BAND * equity) {
        const frac = Math.min(1, (current - desired) / current);
        const qty = BigInt(Math.floor(Number(held.qty) * frac));
        if (qty > 0n) orders.push({ side: 'sell', symbol: sym, qty, max_slippage_bps: SLIP });
      } else if (desired - current > BAND * equity) {
        buys.push({ symbol: sym, amount: desired - current });
      }
    }
    const buyTotal = buys.reduce((a, b) => a + b.amount, 0);
    const spend = Math.min(buyTotal, cash * 0.999);
    for (const b of buys) {
      const amount = buyTotal > 0 ? b.amount * spend / buyTotal : 0;
      const units = BigInt(Math.floor(amount * 1e6));
      if (units >= 1000000n) orders.push({ side: 'buy', symbol: b.symbol, notional_quote_units: units, max_slippage_bps: SLIP });
    }
    return orders.slice(0, state.hello.caps.max_orders_per_bar);
  },
});
