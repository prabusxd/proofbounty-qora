# ProofBounty

A proof-of-work bounty board with SOL escrow, written in [Qora](https://www.qorasdk.dev)
for Solana Devnet. A sponsor locks SOL in a bounty PDA, a worker claims the
slot and submits a proof hash, and the sponsor either approves (automatic
payout minus a board fee) or rejects so the worker can revise. If nobody
delivers before the deadline slot, the sponsor cancels and gets refunded.

Built for the Qora Developer Grant #001. Devnet only; the SOL involved is
test SOL with no monetary value.

## Program

- Source: [`main.qora`](main.qora) (single file, core logic in Qora)
- Program ID (Devnet): `9ngKZ8oVXxBXptmNmryAYosNm6HNqzE9fKQ6CCZCGQMm`
- Deploy signature: `[usBLHfcZCAtQkCevPPY6e6bHPXbwyvMFL5pVcD4SMR1emU78dRsuGBNUHSczwGuFHhP4JHfXHm2tY6pgXhfdgoS](https://explorer.solana.com/tx/usBLHfcZCAtQkCevPPY6e6bHPXbwyvMFL5pVcD4SMR1emU78dRsuGBNUHSczwGuFHhP4JHfXHm2tY6pgXhfdgoS?cluster=devnet)`
- Explorer: https://explorer.solana.com/address/9ngKZ8oVXxBXptmNmryAYosNm6HNqzE9fKQ6CCZCGQMm?cluster=devnet
- Test evidence: [`test-results.json`](test-results.json) and the table below

## Design

Three PDA account types:

| Account | Seeds | Holds |
| --- | --- | --- |
| `Board` | `["board", authority]` | fee_bps (max 1000 = 10%), totals, paused flag |
| `Bounty` | `["bounty", board, bounty_id]` | sponsor, worker, reward lamports (escrowed in the PDA), deadline slot, status, proof hash |
| `Submission` | `["submission", bounty, worker]` | proof hash, revision count (max 5), accepted flag |

Status machine: `Open -> Claimed -> Submitted -> Paid`, with
`Submitted -> Claimed` on reject (revision), and `Open/expired -> Cancelled`.

Instructions (opcode order):

0. `initialize_board(fee_bps)` — create the board PDA.
1. `create_bounty(bounty_id, reward_lamports, deadline_slots_from_now)` — fund escrow via system transfer.
2. `claim` — worker takes the slot; creates the unique submission PDA.
3. `submit_proof(proof_hash)` — store/revise the 32-byte proof hash (non-zero, max 5 revisions).
4. `approve_and_pay` — sponsor approves; worker receives reward minus board fee, fee goes to board authority.
5. `reject` — back to `Claimed` for revision.
6. `cancel_bounty` — refund sponsor when still open or after the deadline; never after payout.
7. `set_paused(paused)` — board authority emergency brake.
8. `update_fee(fee_bps)` — board authority, capped at 10%.

## Safety / validation

- Explicit Qora capabilities (`Signer`, `Mut<PDA<T>>`, `Init<PDA<T>>`, `Recipient`)
  with canonical PDA seeds and `has_one` constraints on every instruction.
- Checked arithmetic everywhere; the fee split uses an overflow-safe split
  formula with source contracts (`requires fee_bps <= 1000`,
  `ensures result <= reward`) verified by `qora test --property/--fuzz`
  (TESTED_SUBSET).
- Anti double-claim: status must be `Open` and the submission PDA is unique
  per (bounty, worker). Anti double-pay: `Paid` is terminal. Anti
  self-approve: worker must differ from sponsor. Deadline enforced with the
  Clock sysvar `slot()`. Proof hash must be non-zero. Fee capped at 10%.
- Rent minimum of the escrow PDA is preserved by `transfer_lamports`.

## Setup from scratch

Requirements: Rust 1.100.1 (rustup), Solana CLI with platform-tools v1.57,
Node 24 for the test client. See the Qora installation docs:
https://www.qorasdk.dev/docs

```sh
# 1. Install the Qora compiler from source
git clone https://github.com/Qorasdk/Qora.git
cd Qora
cargo install --path crates/qora-cli --locked
qora version   # qora 0.1.0 (ABI 2)

# 2. Check and build this program
qora check main.qora
qora test --property main.qora --seed 42
qora build main.qora --release   # writes build/program.so + IDL + manifest

# 3. Deploy to Devnet with a disposable Devnet keypair
solana-keygen new -o deployer.json
# fund it with Devnet SOL from https://faucet.solana.com (devnet)
solana program deploy build/program.so \
  --url https://api.devnet.solana.com \
  --keypair deployer.json

# 4. Run the end-to-end Devnet test
echo <PROGRAM_ID> > PROGRAM_ID.txt
npm install @solana/web3.js && node test-devnet.js
```

The test client uses disposable Devnet keypairs (`deployer`, `sponsor`,
`worker`, `stranger`) kept outside this repo, verifies the Devnet genesis
hash before sending anything, and records every signature in
`test-results.json`.

## Devnet test evidence

Live run 25 Dec 2026, full details in [`test-results.json`](test-results.json).
Verify any signature at
`https://explorer.solana.com/tx/<SIGNATURE>?cluster=devnet`.

Successful flow:

| Step | Signature |
| --- | --- |
| initialize_board | `[4kHsVrLjiHLeo4QZLxXiFanMo9s3jubU8wpTwotNGq3WZSpKggkHJ1qRZNUo2RJctEkTt4RVaY5Xiijtry87MjyQ](https://explorer.solana.com/tx/4kHsVrLjiHLeo4QZLxXiFanMo9s3jubU8wpTwotNGq3WZSpKggkHJ1qRZNUo2RJctEkTt4RVaY5Xiijtry87MjyQ?cluster=devnet)` |
| create_bounty | `[HQavCLaY85DfDTzVsK51jBpeV1vd2Ghpa96q96k8j3T3799ALSRWHQDbuiv1XrrPjxV9UUXSdWtsgEDvq51sWPm](https://explorer.solana.com/tx/HQavCLaY85DfDTzVsK51jBpeV1vd2Ghpa96q96k8j3T3799ALSRWHQDbuiv1XrrPjxV9UUXSdWtsgEDvq51sWPm?cluster=devnet)` |
| claim | `[54ubrMSa24h2GAjYPTDmbkogda2W7e4vQv9eDFFwfm4wkrs7zGg6fUY6Qis1PevLa9DbhKH97AjoLqiBcoiPFGyB](https://explorer.solana.com/tx/54ubrMSa24h2GAjYPTDmbkogda2W7e4vQv9eDFFwfm4wkrs7zGg6fUY6Qis1PevLa9DbhKH97AjoLqiBcoiPFGyB?cluster=devnet)` |
| submit_proof | `[LSsK1Ne8unFuJEBuf5mWCPL7T9LgSQt3wQoN3Ujakf3bbnukKSnaKyuajrHpT7cWnsitYyFK8JVajDEMJtjiEvJ](https://explorer.solana.com/tx/LSsK1Ne8unFuJEBuf5mWCPL7T9LgSQt3wQoN3Ujakf3bbnukKSnaKyuajrHpT7cWnsitYyFK8JVajDEMJtjiEvJ?cluster=devnet)` |
| reject_proof | `[5XDkbHAY7JiM2VYY3VFaCjFAN297phVZ2xfAE42wfeoakmcWaEDPArMeM1uRwiV9jMWWdYN7QnyZPkS518g87cME](https://explorer.solana.com/tx/5XDkbHAY7JiM2VYY3VFaCjFAN297phVZ2xfAE42wfeoakmcWaEDPArMeM1uRwiV9jMWWdYN7QnyZPkS518g87cME?cluster=devnet)` |
| submit_proof_revision | `[Cm3h3vx2k55NjVPNXTwUPCi8iBcFRW6dreU2gNzoorwTGvAB4cqTGyftiBvQTn1cKCPxiKvuiMsT6qq8KJKqizY](https://explorer.solana.com/tx/Cm3h3vx2k55NjVPNXTwUPCi8iBcFRW6dreU2gNzoorwTGvAB4cqTGyftiBvQTn1cKCPxiKvuiMsT6qq8KJKqizY?cluster=devnet)` |
| approve_and_pay | `[3KuN1TSF5oCm4jw5qzvjzjequvHaEYRVdNq6VgGFSQusEQwo4p1bqR47SuXXzADZHuwMFcYkVtQEzCpXmFpfCFh9](https://explorer.solana.com/tx/3KuN1TSF5oCm4jw5qzvjzjequvHaEYRVdNq6VgGFSQusEQwo4p1bqR47SuXXzADZHuwMFcYkVtQEzCpXmFpfCFh9?cluster=devnet)` |

Worker payout checked exact: **48,750,000 lamports** =
50,000,000 reward minus 2.5% board fee (250 bps).

Rejected transactions with confirmed on-chain receipts:

| Case | Error | Signature |
| --- | --- | --- |
| create_bounty reward 0 | Custom 1030 | `[5fmPfBxvi5pgb4UAY4SpLQvsJbXQvNVcPXTgDe5TJZbRuzS4xGTGGvgVNGSGiHxZEAxCbdKq3pgvkAvFyxSB98fk](https://explorer.solana.com/tx/5fmPfBxvi5pgb4UAY4SpLQvsJbXQvNVcPXTgDe5TJZbRuzS4xGTGGvgVNGSGiHxZEAxCbdKq3pgvkAvFyxSB98fk?cluster=devnet)` |
| second claim by another worker | Custom 1033 | `[26eCgKgU5ysMAyqxeX2L4VmFyycJZ256NzD62jsbTjmJNoTdE6iGoinWACJ9TnnCSTrEWSPuLmEhMnoQiGWWpQ2J](https://explorer.solana.com/tx/26eCgKgU5ysMAyqxeX2L4VmFyycJZ256NzD62jsbTjmJNoTdE6iGoinWACJ9TnnCSTrEWSPuLmEhMnoQiGWWpQ2J?cluster=devnet)` |
| approve by non-sponsor | Custom 4 | `[4FMxjVxNChRaozRwyWYxyKDqBCXzZsE8dEigTrtSe9XKqCaVRQiJy4qwFVtkShTznauuFMReAuzDEs4zjiwuz4Zx](https://explorer.solana.com/tx/4FMxjVxNChRaozRwyWYxyKDqBCXzZsE8dEigTrtSe9XKqCaVRQiJy4qwFVtkShTznauuFMReAuzDEs4zjiwuz4Zx?cluster=devnet)` |
| cancel after paid | Custom 1041 | `[2wupukubGPrXcAgKGuXdNDAghQqxD1vYzHKcHn959UhuXsbi4CiC1ispQ2qMJhrpHKT6hyGMLjePfH7qSHUFo6XK](https://explorer.solana.com/tx/2wupukubGPrXcAgKGuXdNDAghQqxD1vYzHKcHn959UhuXsbi4CiC1ispQ2qMJhrpHKT6hyGMLjePfH7qSHUFo6XK?cluster=devnet)` |
| double pay | Custom 1038 | `[KkBvGgBbzcYgYxFUeFj5Rj9rRgLfHYF4jDL8BdhPjVgdp2VfbGXh8GEt1GZVRrJKKsruoPkUJxCnJc62cUu3A1M](https://explorer.solana.com/tx/KkBvGgBbzcYgYxFUeFj5Rj9rRgLfHYF4jDL8BdhPjVgdp2VfbGXh8GEt1GZVRrJKKsruoPkUJxCnJc62cUu3A1M?cluster=devnet)` |

## Limitations (honest)

- Qora 0.1.0 is experimental and unaudited; this program is a grant demo,
  not production software.
- Proof is a hash only; judging work quality is the sponsor's job off-chain.
- One worker per bounty; no partial payouts, no SPL tokens, no frontend.
