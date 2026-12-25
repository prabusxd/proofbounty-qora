# Qora Developer Grant #001 submission

Status: Devnet deploy, live tests, GitHub publish, and X quote submission completed 25 Dec 2026.
Quote: https://x.com/xjackyoung36/status/2136449961260896298

---

ProofBounty — a proof-of-work bounty board with SOL escrow, built in Qora and deployed on Solana Devnet.

Sponsor locks SOL in a bounty PDA, worker claims and submits a proof hash, sponsor approves for automatic payout (minus board fee) or rejects for revision. 9 instructions, 3 PDA account types, status machine, slot deadlines, has_one + canonical seeds, checked arithmetic, fee-split source contracts tested with qora property/fuzz.

Repo: https://github.com/prabusxd/proofbounty-qora
Program ID (Devnet): 9ngKZ8oVXxBXptmNmryAYosNm6HNqzE9fKQ6CCZCGQMm
Explorer: https://explorer.solana.com/address/9ngKZ8oVXxBXptmNmryAYosNm6HNqzE9fKQ6CCZCGQMm?cluster=devnet
Deploy tx: [usBLHfcZCAtQkCevPPY6e6bHPXbwyvMFL5pVcD4SMR1emU78dRsuGBNUHSczwGuFHhP4JHfXHm2tY6pgXhfdgoS](https://explorer.solana.com/tx/usBLHfcZCAtQkCevPPY6e6bHPXbwyvMFL5pVcD4SMR1emU78dRsuGBNUHSczwGuFHhP4JHfXHm2tY6pgXhfdgoS?cluster=devnet)
Approve-and-pay tx: [3KuN1TSF5oCm4jw5qzvjzjequvHaEYRVdNq6VgGFSQusEQwo4p1bqR47SuXXzADZHuwMFcYkVtQEzCpXmFpfCFh9](https://explorer.solana.com/tx/3KuN1TSF5oCm4jw5qzvjzjequvHaEYRVdNq6VgGFSQusEQwo4p1bqR47SuXXzADZHuwMFcYkVtQEzCpXmFpfCFh9?cluster=devnet)
Worker payout verified exact: 48,750,000 lamports (50,000,000 reward - 2.5% fee).
Rejected-tx evidence: double claim [26eCgKgU5ysMAyqxeX2L4VmFyycJZ256NzD62jsbTjmJNoTdE6iGoinWACJ9TnnCSTrEWSPuLmEhMnoQiGWWpQ2J](https://explorer.solana.com/tx/26eCgKgU5ysMAyqxeX2L4VmFyycJZ256NzD62jsbTjmJNoTdE6iGoinWACJ9TnnCSTrEWSPuLmEhMnoQiGWWpQ2J?cluster=devnet) · non-sponsor approve [4FMxjVxNChRaozRwyWYxyKDqBCXzZsE8dEigTrtSe9XKqCaVRQiJy4qwFVtkShTznauuFMReAuzDEs4zjiwuz4Zx](https://explorer.solana.com/tx/4FMxjVxNChRaozRwyWYxyKDqBCXzZsE8dEigTrtSe9XKqCaVRQiJy4qwFVtkShTznauuFMReAuzDEs4zjiwuz4Zx?cluster=devnet) · cancel after paid [2wupukubGPrXcAgKGuXdNDAghQqxD1vYzHKcHn959UhuXsbi4CiC1ispQ2qMJhrpHKT6hyGMLjePfH7qSHUFo6XK](https://explorer.solana.com/tx/2wupukubGPrXcAgKGuXdNDAghQqxD1vYzHKcHn959UhuXsbi4CiC1ispQ2qMJhrpHKT6hyGMLjePfH7qSHUFo6XK?cluster=devnet) · double pay [KkBvGgBbzcYgYxFUeFj5Rj9rRgLfHYF4jDL8BdhPjVgdp2VfbGXh8GEt1GZVRrJKKsruoPkUJxCnJc62cUu3A1M](https://explorer.solana.com/tx/KkBvGgBbzcYgYxFUeFj5Rj9rRgLfHYF4jDL8BdhPjVgdp2VfbGXh8GEt1GZVRrJKKsruoPkUJxCnJc62cUu3A1M?cluster=devnet)
