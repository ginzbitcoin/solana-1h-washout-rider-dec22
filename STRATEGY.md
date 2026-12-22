# Strategy: staged washout rider (causal)

Deterministic, long-only, paper-money bot for hourly Solana bars. It uses only
bars already received: no future bars, no fitted dev schedule, no clock, no
randomness, no network.

- Dip score per symbol: minus the 48h log return, plus half the 6h return
  relative to SOL. A symbol still falling more than 4% over the last 2h is
  skipped until the fall slows.
- Target weight rises smoothly once the score passes 4%: weight is
  24% * x / (1 + x) with x = (score - 4%) / (4% * sqrt(vol / 0.8%)), where
  vol is the trailing 24h hourly volatility. Deeper, calmer washouts get
  larger positions; gross exposure is capped at 95%.
- As price recovers the dip score shrinks, so target weights decay and the
  bot sells into the bounce instead of holding a fixed position.
- Strong-uptrend sleeve: only when SOL is up more than 2% over 24h and
  positive over 48h, the three relative-strength leaders (12h return plus
  half the 6h relative return) are held at at least 20% each, so a rising
  window is not sat out in cash.
- Orders are sent only when the gap to target exceeds 3% of equity, which
  keeps turnover and fees down. Buys are limited to available cash; sell
  proceeds are never spent in the same reply. Max slippage is 500 bps.

Two causal variants were graded locally on the dev kit: V1 (fixed dip scale)
scored +272.11 USDC net PnL and V2 (volatility-scaled, with the uptrend
sleeve) scored +279.23 USDC with lower drawdown, so V2 is the submitted bot.
