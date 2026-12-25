# Draf quote submisi Qora Developer Grant #001

Status: deploy Devnet + tes nyata + publish GitHub SELESAI 25 Des 2026. Sisa: user quote postingan asli
https://x.com/i/status/2136183891052667205 dari HP sebelum
1 Januari 2027 06.59 WIB. Muse tidak posting atas nama user.

---

ProofBounty — a proof-of-work bounty board with SOL escrow, built in Qora and deployed on Solana Devnet.

Sponsor locks SOL in a bounty PDA, worker claims and submits a proof hash, sponsor approves for automatic payout (minus board fee) or rejects for revision. 9 instructions, 3 PDA account types, status machine, slot deadlines, has_one + canonical seeds, checked arithmetic, fee-split source contracts tested with qora property/fuzz.

Repo: https://github.com/prabusxd/proofbounty-qora
Program ID (Devnet): 9ngKZ8oVXxBXptmNmryAYosNm6HNqzE9fKQ6CCZCGQMm
Explorer: https://explorer.solana.com/address/9ngKZ8oVXxBXptmNmryAYosNm6HNqzE9fKQ6CCZCGQMm?cluster=devnet
Deploy tx: usBLHfcZCAtQkCevPPY6e6bHPXbwyvMFL5pVcD4SMR1emU78dRsuGBNUHSczwGuFHhP4JHfXHm2tY6pgXhfdgoS
Approve-and-pay tx: 3KuN1TSF5oCm4jw5qzvjzjequvHaEYRVdNq6VgGFSQusEQwo4p1bqR47SuXXzADZHuwMFcYkVtQEzCpXmFpfCFh9
Worker payout verified exact: 48,750,000 lamports (50,000,000 reward - 2.5% fee).
Rejected-tx evidence: double claim 26eCgKgU5ysMAyqxeX2L4VmFyycJZ256NzD62jsbTjmJNoTdE6iGoinWACJ9TnnCSTrEWSPuLmEhMnoQiGWWpQ2J · non-sponsor approve 4FMxjVxNChRaozRwyWYxyKDqBCXzZsE8dEigTrtSe9XKqCaVRQiJy4qwFVtkShTznauuFMReAuzDEs4zjiwuz4Zx · cancel after paid 2wupukubGPrXcAgKGuXdNDAghQqxD1vYzHKcHn959UhuXsbi4CiC1ispQ2qMJhrpHKT6hyGMLjePfH7qSHUFo6XK · double pay KkBvGgBbzcYgYxFUeFj5Rj9rRgLfHYF4jDL8BdhPjVgdp2VfbGXh8GEt1GZVRrJKKsruoPkUJxCnJc62cUu3A1M
