# Solana 1H Washout Rider

[![make.fun · u-bryanphan-solana-1h-bar-paper-8d67937f](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-8d67937f.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-8d67937f)
[![rank](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-8d67937f/ginzbitcoin/solana-1h-washout-rider-dec22/rank.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-8d67937f)
[![reward](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-8d67937f/ginzbitcoin/solana-1h-washout-rider-dec22/reward.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-8d67937f)

Causal staged washout dip bot for hourly Solana bars, built for the
[make.fun bounty](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f)
"Solana 1H Bar Paper Sprint (Dec 22)".

Paper money only. Deterministic, long-only, no future bars and no fitted
schedule: target weights grow with the depth of a 48h washout (volatility
scaled, relative-strength tilted) and decay as price recovers, so the bot
buys staged dips and sells into the bounce. A strong-uptrend sleeve holds
relative-strength leaders when SOL is clearly rising. See STRATEGY.md.

Local dev-kit grade: net PnL +279.23 USDC on 10,000 USDC, 93 trades,
max drawdown 2.73%.

Run with the make.fun bars harness: `node main.ts` (protocol
agent-fun/bars-replay/v1, vendor shim in `vendor/makefun-bars.ts`).

MIT licensed.
