// Run: node tests/tap.test.js
'use strict';
const Tap = require('../js/tap-model.js');

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.error('FAIL:', msg); } }

// IEEE 1149.1 figure 6-1, written out independently by state name.
const SPEC = [
  ['Test-Logic-Reset', 'Run-Test/Idle', 'Test-Logic-Reset'],
  ['Run-Test/Idle', 'Run-Test/Idle', 'Select-DR'],
  ['Select-DR', 'Capture-DR', 'Select-IR'],
  ['Capture-DR', 'Shift-DR', 'Exit1-DR'],
  ['Shift-DR', 'Shift-DR', 'Exit1-DR'],
  ['Exit1-DR', 'Pause-DR', 'Update-DR'],
  ['Pause-DR', 'Pause-DR', 'Exit2-DR'],
  ['Exit2-DR', 'Shift-DR', 'Update-DR'],
  ['Update-DR', 'Run-Test/Idle', 'Select-DR'],
  ['Select-IR', 'Capture-IR', 'Test-Logic-Reset'],
  ['Capture-IR', 'Shift-IR', 'Exit1-IR'],
  ['Shift-IR', 'Shift-IR', 'Exit1-IR'],
  ['Exit1-IR', 'Pause-IR', 'Update-IR'],
  ['Pause-IR', 'Pause-IR', 'Exit2-IR'],
  ['Exit2-IR', 'Shift-IR', 'Update-IR'],
  ['Update-IR', 'Run-Test/Idle', 'Select-DR'],
];
const byName = {}; for (const k in Tap.STATES) byName[Tap.STATES[k]] = k;

ok(Object.keys(Tap.NEXT).length === 16, '16 states');
for (const [s, n0, n1] of SPEC) {
  for (const [tms, want] of [[0, n0], [1, n1]]) {
    const t = new Tap(); t.state = byName[s];
    t.clock(tms, 0);
    ok(Tap.STATES[t.state] === want, `${s} --TMS ${tms}--> ${want}, got ${Tap.STATES[t.state]}`);
  }
}

// Five TMS=1 pulses reach Test-Logic-Reset from every state.
for (const k in Tap.NEXT) {
  const t = new Tap(); t.state = k; t.ir = Tap.PROGRAM;
  for (let i = 0; i < 5; i++) t.clock(1, 0);
  ok(t.state === 'TLR', `5x TMS1 from ${k} reaches TLR`);
  ok(t.ir === Tap.BYPASS, `TLR forces BYPASS from ${k}`);
}

// Walk the TAP to a state using the minimal path from TLR.
function goShiftIR(t) { [1,1,1,1,1, 0, 1,1, 0, 0].forEach(m => t.clock(m, 0)); }
function goShiftDR(t) { [1,1,1,1,1, 0, 1, 0, 0].forEach(m => t.clock(m, 0)); }

// IR capture value has LSBs 01 and comes out first.
{
  const t = new Tap(); goShiftIR(t);
  ok(t.state === 'SHIR', 'reached Shift-IR');
  const outs = [];
  for (let i = 0; i < 4; i++) outs.push(t.clock(0, 0));
  ok(outs[0] === 1 && outs[1] === 0, 'IR capture LSBs are 01');
  ok(outs.join('') === '1000', 'IR capture 0001 shifted out LSB first');
}

// BYPASS is one bit: a pattern on TDI comes out delayed by one pulse, first bit 0.
{
  const t = new Tap(); goShiftDR(t);
  ok(t.drSelected() === 'bypass', 'BYPASS selected after reset');
  const inBits = [1,0,1,1,0,0,1,0,1,1];
  const outs = inBits.map(b => t.clock(0, b));
  ok(outs[0] === 0, 'bypass captures 0');
  for (let i = 1; i < inBits.length; i++) ok(outs[i] === inBits[i - 1], `bypass delay at bit ${i}`);
}

// TDO is high impedance outside shift states.
{
  const t = new Tap();
  [1, 0, 1, 0].forEach(m => ok(t.clock(m, 1) === null, 'TDO idle is Z'));
}

// Deserializer: every 7th shifted bit makes a word whose bit c is the c-th bit sent.
{
  const t = new Tap();
  [1,1,1,1,1, 0, 1,1, 0, 0].forEach(m => t.clock(m, 0));         // to Shift-IR
  [0,1,0,0].forEach((b, i) => t.clock(i === 3 ? 1 : 0, b));       // PROGRAM
  [1, 1, 0, 0].forEach(m => t.clock(m, 0));                        // Update-IR, Select-DR, Capture-DR, Shift-DR
  ok(t.state === 'SHDR' && t.drSelected() === 'word', 'PROGRAM selects the word deserializer');
  const bits = [1,0,0,1,1,0,1];
  bits.forEach((b, i) => { t.clock(0, b); ok(t.pushed === (i === 6), `push only on bit 7 (bit ${i})`); });
  ok(t.fifo.length === 1, 'one word in the FIFO');
  ok(t.fifo[0].w === parseInt(bits.slice().reverse().join(''), 2), 'word bit c is the c-th bit sent');
  // the clock gate stays shut until the synchronizer delay has passed
  ok(t.progClock() === false && t.loads === 0, 'gate shut on the first prog_clk');
  ok(t.progClock() === true && t.loads === 1, 'gate opens after 2 prog_clk');
  ok(bits.every((b, c) => t.grid[c] === b), 'word lands in row 0, one bit per column');
  ok(t.progClock() === false, 'gate shut when the FIFO is empty');
}

// All 7 columns shift on the same edge.
{
  const t = new Tap();
  t.grid = Array.from({ length: 49 }, (_, i) => (i < 7 ? 1 : 0));
  t.fifo.push({ w: 0, age: 5 });
  t.progClock();
  ok(t.grid.slice(0, 7).every(b => b === 0) && t.grid.slice(7, 14).every(b => b === 1), 'one pulse moves every column down one row');
}

// Full load sequence, many patterns.
function rnd(seed) { return () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; }
const r = rnd(7);
const patterns = [new Array(49).fill(0), new Array(49).fill(1), Array.from({length:49}, (_, i) => i & 1)];
for (let k = 0; k < 20; k++) patterns.push(Array.from({ length: 49 }, () => (r() < 0.5 ? 1 : 0)));
for (const [pi, pat] of patterns.entries()) {
  const t = new Tap();
  const ks = Object.keys(Tap.NEXT); t.state = ks[pi % 16];
  t.grid = Array.from({ length: 49 }, () => (r() < 0.5 ? 1 : 0));
  const seq = Tap.loadSequence(pat);
  let pushes = 0;
  for (const st of seq) { t.step(st.tms, st.tdi); if (t.pushed) pushes++; }
  ok(t.state === 'RTI', `pattern ${pi}: ends in Run-Test/Idle`);
  ok(t.ir === Tap.PROGRAM, `pattern ${pi}: IR holds PROGRAM`);
  ok(pushes === 7, `pattern ${pi}: 7 words pushed`);
  ok(t.loads === 7, `pattern ${pi}: 7 gated prog_clk pulses`);
  ok(t.fifo.length === 0 && t.overflow === 0, `pattern ${pi}: FIFO drained, no overflow`);
  ok(t.grid.join('') === pat.join(''), `pattern ${pi}: grid holds pattern`);
  ok(seq.filter(s => s.phase === 'dr').length === 49, `pattern ${pi}: 49 DR shifts`);
}

// Reset does not clear the configuration flops; power cycle does.
{
  const t = new Tap(); const pat = Array.from({ length: 49 }, (_, i) => (i % 3 ? 0 : 1));
  Tap.loadSequence(pat).forEach(s => t.step(s.tms, s.tdi));
  for (let i = 0; i < 5; i++) t.step(1, 0);
  ok(t.grid.join('') === pat.join(''), 'TAP reset keeps the flops');
  t.powerOn();
  ok(t.grid.every(b => b === 0), 'power cycle clears the flops');
}

// BYPASS never touches the chains.
{
  const t = new Tap(); goShiftDR(t);
  for (let i = 0; i < 30; i++) t.step(0, 1);
  ok(t.loads === 0 && t.grid.every(b => b === 0), 'BYPASS shifts never reach the chains');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
