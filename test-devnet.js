// ProofBounty Devnet end-to-end test. Disposable Devnet keypairs only.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, sendAndConfirmTransaction, LAMPORTS_PER_SOL } = require('@solana/web3.js');

const RPC = 'https://api.devnet.solana.com';
const KEYS = path.join(__dirname, '..', '..', '.keys');
const programId = new PublicKey(fs.readFileSync(path.join(__dirname, '..', 'PROGRAM_ID.txt'), 'utf8').trim());
const conn = new Connection(RPC, { commitment: 'confirmed', wsEndpoint: 'wss://api.devnet.solana.com', disableRetryOnRateLimit: false });
async function sendAndConfirm(tx, signers, opts = {}) {
  const { blockhash } = await conn.getLatestBlockhash('confirmed');
  tx.recentBlockhash = blockhash; tx.feePayer = signers[0].publicKey;
  tx.sign(...signers);
  const sig = await conn.sendRawTransaction(tx.serialize(), { skipPreflight: !!opts.skipPreflight, maxRetries: 5 });
  for (let i = 0; i < 60; i++) {
    const st = await conn.getSignatureStatus(sig, { searchTransactionHistory: true });
    if (st && st.value && (st.value.confirmationStatus === 'confirmed' || st.value.confirmationStatus === 'finalized')) return sig;
    await new Promise(r => setTimeout(r, 2000));
  }
  throw new Error('confirm timeout ' + sig);
}
const load = (n) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path.join(KEYS, n + '.json'), 'utf8'))));
const deployer = load('deployer'), sponsor = load('sponsor'), worker = load('worker'), stranger = load('stranger');
const results = { programId: programId.toBase58(), rpc: RPC, steps: [] };

const u64 = (v) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(v)); return b; };
const u8 = (v) => Buffer.from([v]);
const addr = (pk) => pk.toBuffer();
function ix(opcode, keys, args) {
  const data = Buffer.concat([u64(opcode).subarray(0, 4), ...args]);
  return new TransactionInstruction({ programId, keys, data });
}
const meta = (pk, signer, writable) => ({ pubkey: pk, isSigner: signer, isWritable: writable });
const pda = (seeds) => PublicKey.findProgramAddressSync(seeds, programId);

async function send(label, instruction, signers, expectFail) {
  const tx = new Transaction().add(instruction);
  try {
    const sig = await sendAndConfirm(tx, signers, { skipPreflight: !!expectFail, commitment: 'confirmed' });
    const st = await conn.getSignatureStatus(sig, { searchTransactionHistory: true });
    const err = st && st.value ? st.value.err : null;
    results.steps.push({ label, signature: sig, err, slot: st && st.value ? st.value.slot : null });
    console.log(label, sig, err ? 'ERR ' + JSON.stringify(err) : 'OK');
    return sig;
  } catch (e) {
    results.steps.push({ label, error: String(e.message || e).slice(0, 500) });
    console.log(label, 'THREW', String(e.message || e).slice(0, 300));
    if (!expectFail) throw e;
  }
}

(async () => {
  const genesis = await conn.getGenesisHash();
  console.log('genesis', genesis);
  if (genesis !== 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG') throw new Error('not devnet');
  // fund actors from deployer
  for (const [kp, sol] of [[sponsor, 0.3], [worker, 0.05], [stranger, 0.05]]) {
    const bal = await conn.getBalance(kp.publicKey);
    if (bal < sol * LAMPORTS_PER_SOL / 2) {
      const sig = await sendAndConfirm(new Transaction().add(SystemProgram.transfer({ fromPubkey: deployer.publicKey, toPubkey: kp.publicKey, lamports: sol * LAMPORTS_PER_SOL })), [deployer]);
      results.steps.push({ label: 'fund ' + kp.publicKey.toBase58(), signature: sig });
      console.log('fund', kp.publicKey.toBase58(), sig);
    }
  }
  const [board, boardBump] = pda([Buffer.from('board'), deployer.publicKey.toBuffer()]);
  const bountyId = 1;
  const [bounty, bountyBump] = pda([Buffer.from('bounty'), board.toBuffer(), u64(bountyId)]);
  const [submission, subBump] = pda([Buffer.from('submission'), bounty.toBuffer(), worker.publicKey.toBuffer()]);
  const [strangerSub, strangerSubBump] = pda([Buffer.from('submission'), bounty.toBuffer(), stranger.publicKey.toBuffer()]);
  results.accounts = { board: board.toBase58(), bounty: bounty.toBase58(), submission: submission.toBase58(), authority: deployer.publicKey.toBase58(), sponsor: sponsor.publicKey.toBase58(), worker: worker.publicKey.toBase58() };
  console.log(results.accounts);

  if (!(await conn.getAccountInfo(board))) {
    await send('initialize_board', ix(0, [meta(deployer.publicKey, true, true), meta(board, false, true), meta(SystemProgram.programId, false, false)], [u64(250), u8(boardBump)]), [deployer]);
  }
  const reward = 50_000_000; // 0.05 SOL
  if (!(await conn.getAccountInfo(bounty))) {
    await send('create_bounty', ix(1, [meta(sponsor.publicKey, true, true), meta(board, false, true), meta(bounty, false, true), meta(SystemProgram.programId, false, false)], [addr(deployer.publicKey), u64(bountyId), u64(reward), u64(100000), u8(boardBump), u8(bountyBump)]), [sponsor]);
  }
  // rejection: create_bounty reward 0
  const [bounty2, bounty2Bump] = pda([Buffer.from('bounty'), board.toBuffer(), u64(2)]);
  await send('reject_create_zero_reward', ix(1, [meta(sponsor.publicKey, true, true), meta(board, false, true), meta(bounty2, false, true), meta(SystemProgram.programId, false, false)], [addr(deployer.publicKey), u64(2), u64(0), u64(100000), u8(boardBump), u8(bounty2Bump)]), [sponsor], true);

  await send('claim', ix(2, [meta(worker.publicKey, true, true), meta(bounty, false, true), meta(submission, false, true), meta(SystemProgram.programId, false, false)], [addr(board), u64(bountyId), u8(bountyBump), u8(subBump)]), [worker]);
  // rejection: second claim by stranger
  await send('reject_second_claim', ix(2, [meta(stranger.publicKey, true, true), meta(bounty, false, true), meta(strangerSub, false, true), meta(SystemProgram.programId, false, false)], [addr(board), u64(bountyId), u8(bountyBump), u8(strangerSubBump)]), [stranger], true);

  const proof = crypto.createHash('sha256').update('proofbounty demo proof v1').digest();
  await send('submit_proof', ix(3, [meta(worker.publicKey, true, false), meta(bounty, false, true), meta(submission, false, true)], [addr(board), u64(bountyId), proof, u8(bountyBump), u8(subBump)]), [worker]);
  await send('reject_proof', ix(5, [meta(sponsor.publicKey, true, false), meta(bounty, false, true), meta(submission, false, true)], [addr(board), u64(bountyId), addr(worker.publicKey), u8(bountyBump), u8(subBump)]), [sponsor]);
  const proof2 = crypto.createHash('sha256').update('proofbounty demo proof v2 revised').digest();
  await send('submit_proof_revision', ix(3, [meta(worker.publicKey, true, false), meta(bounty, false, true), meta(submission, false, true)], [addr(board), u64(bountyId), proof2, u8(bountyBump), u8(subBump)]), [worker]);
  // rejection: approve by stranger (not sponsor)
  await send('reject_approve_by_stranger', ix(4, [meta(stranger.publicKey, true, true), meta(board, false, true), meta(bounty, false, true), meta(submission, false, true), meta(worker.publicKey, false, true), meta(deployer.publicKey, false, true)], [addr(deployer.publicKey), u64(bountyId), addr(worker.publicKey), u8(boardBump), u8(bountyBump), u8(subBump)]), [stranger], true);

  const workerBefore = await conn.getBalance(worker.publicKey);
  await send('approve_and_pay', ix(4, [meta(sponsor.publicKey, true, true), meta(board, false, true), meta(bounty, false, true), meta(submission, false, true), meta(worker.publicKey, false, true), meta(deployer.publicKey, false, true)], [addr(deployer.publicKey), u64(bountyId), addr(worker.publicKey), u8(boardBump), u8(bountyBump), u8(subBump)]), [sponsor]);
  const workerAfter = await conn.getBalance(worker.publicKey);
  results.workerPayoutLamports = workerAfter - workerBefore;
  console.log('worker payout lamports', results.workerPayoutLamports, 'expected', reward - Math.floor(reward * 250 / 10000));
  // rejection: cancel after paid
  await send('reject_cancel_after_paid', ix(6, [meta(sponsor.publicKey, true, true), meta(bounty, false, true)], [addr(board), u64(bountyId), u8(bountyBump)]), [sponsor], true);
  // rejection: double pay
  await send('reject_double_pay', ix(4, [meta(sponsor.publicKey, true, true), meta(board, false, true), meta(bounty, false, true), meta(submission, false, true), meta(worker.publicKey, false, true), meta(deployer.publicKey, false, true)], [addr(deployer.publicKey), u64(bountyId), addr(worker.publicKey), u8(boardBump), u8(bountyBump), u8(subBump)]), [sponsor], true);

  fs.writeFileSync(path.join(__dirname, '..', 'test-results.json'), JSON.stringify(results, null, 2));
  console.log('done');
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(__dirname, '..', 'test-results.json'), JSON.stringify(results, null, 2)); process.exit(1); });
