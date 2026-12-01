/*
 * IEEE 1149.1 TAP controller model feeding 7 parallel configuration chains.
 *
 * Data path, as on the chip:
 *   TDI -> 7-bit word deserializer (TCK) -> async FIFO -> gated prog_clk
 *   -> 7 column chains, 7 flops deep, all shifted on the same edge.
 * Each completed word holds one bit per column. One gated prog_clk pulse
 * moves every column down by one row, and the new word enters row 0.
 *
 * The 16-state machine and its transitions are the standard ones.
 * Demo choices (not the project RTL): a 4-bit IR, PROGRAM = 0010,
 * FIFO depth 4, a 2-cycle synchronizer delay, and both clocks
 * ticking once per step.
 *
 * Timing per TCK pulse:
 *   rising edge  : act on the current state (capture / shift), then move on TMS
 *   falling edge : update IR if the new state is Update-IR
 * Shift registers shift toward TDO. TDI enters at the top bit.
 */
(function (root) {
  'use strict';

  var S = {
    TLR: 'Test-Logic-Reset', RTI: 'Run-Test/Idle',
    SDR: 'Select-DR', CDR: 'Capture-DR', SHDR: 'Shift-DR', E1DR: 'Exit1-DR',
    PDR: 'Pause-DR', E2DR: 'Exit2-DR', UDR: 'Update-DR',
    SIR: 'Select-IR', CIR: 'Capture-IR', SHIR: 'Shift-IR', E1IR: 'Exit1-IR',
    PIR: 'Pause-IR', E2IR: 'Exit2-IR', UIR: 'Update-IR'
  };

  /* NEXT[state] = [next on TMS 0, next on TMS 1] */
  var NEXT = {
    TLR: ['RTI', 'TLR'], RTI: ['RTI', 'SDR'],
    SDR: ['CDR', 'SIR'], CDR: ['SHDR', 'E1DR'], SHDR: ['SHDR', 'E1DR'],
    E1DR: ['PDR', 'UDR'], PDR: ['PDR', 'E2DR'], E2DR: ['SHDR', 'UDR'], UDR: ['RTI', 'SDR'],
    SIR: ['CIR', 'TLR'], CIR: ['SHIR', 'E1IR'], SHIR: ['SHIR', 'E1IR'],
    E1IR: ['PIR', 'UIR'], PIR: ['PIR', 'E2IR'], E2IR: ['SHIR', 'UIR'], UIR: ['RTI', 'SDR']
  };

  var IR_BITS = 4;
  var BYPASS = 15;      /* 1111, required all-ones */
  var PROGRAM = 2;      /* 0010, demo opcode */
  var IR_CAPTURE = 1;   /* 0001, LSBs must be 01 */
  var COLS = 7, ROWS = 7, N = 49;
  var FIFO_DEPTH = 4, SYNC = 2;

  function irName(v) {
    if (v === BYPASS) return 'BYPASS';
    if (v === PROGRAM) return 'PROGRAM';
    return 'unused, acts as BYPASS';
  }

  function Tap() { this.powerOn(); }

  Tap.prototype.powerOn = function () {
    this.state = 'TLR';
    this.ir = BYPASS;
    this.irShift = 0;
    this.bypass = 0;
    this.word = 0;       /* deserializer shift register */
    this.count = 0;      /* bits since the last full word */
    this.fifo = [];      /* {w, age} */
    this.overflow = 0;
    this.grid = new Array(N).fill(0); /* index r*7+c, row 0 at the top */
    this.tdo = null;     /* null = high impedance */
    this.pulses = 0;
    this.loads = 0;      /* gated prog_clk pulses that shifted the chains */
    this.pushed = false; /* a word entered the FIFO on the last TCK */
    this.gclk = false;   /* the last prog_clk got through the clock gate */
  };

  Tap.prototype.drSelected = function () {
    return this.ir === PROGRAM ? 'word' : 'bypass';
  };

  /* One full TCK pulse. Returns the bit driven on TDO for this pulse, or null. */
  Tap.prototype.clock = function (tms, tdi) {
    tms = tms ? 1 : 0; tdi = tdi ? 1 : 0;
    var s = this.state, out = null;
    this.pushed = false;

    /* rising edge: actions belong to the state we are leaving */
    switch (s) {
      case 'CIR': this.irShift = IR_CAPTURE; break;
      case 'SHIR':
        out = this.irShift & 1;
        this.irShift = (this.irShift >> 1) | (tdi << (IR_BITS - 1));
        break;
      case 'CDR':
        if (this.drSelected() === 'bypass') this.bypass = 0;
        else { this.word = 0; this.count = 0; }
        break;
      case 'SHDR':
        if (this.drSelected() === 'bypass') {
          out = this.bypass; this.bypass = tdi;
        } else {
          out = this.word & 1;
          this.word = (this.word >> 1) | (tdi << (COLS - 1));
          if (++this.count === COLS) {
            /* the first bit shifted in has reached bit 0: bit c is column c */
            if (this.fifo.length < FIFO_DEPTH) this.fifo.push({ w: this.word, age: 0 });
            else this.overflow++;
            this.count = 0;
            this.pushed = true;
          }
        }
        break;
    }

    var nx = NEXT[s][tms];
    this.state = nx;

    /* falling edge */
    if (nx === 'UIR') this.ir = this.irShift & ((1 << IR_BITS) - 1);
    if (nx === 'TLR') this.ir = BYPASS;

    this.tdo = out;
    this.pulses++;
    return out;
  };

  /* One prog_clk pulse. The clock gate opens only when a synchronized word is waiting. */
  Tap.prototype.progClock = function () {
    for (var i = 0; i < this.fifo.length; i++) this.fifo[i].age++;
    this.gclk = this.fifo.length > 0 && this.fifo[0].age >= SYNC;
    if (!this.gclk) return false;
    var w = this.fifo.shift().w;
    for (var r = ROWS - 1; r > 0; r--)
      for (var c = 0; c < COLS; c++) this.grid[r * COLS + c] = this.grid[(r - 1) * COLS + c];
    for (var k = 0; k < COLS; k++) this.grid[k] = (w >> k) & 1;
    this.loads++;
    return true;
  };

  /* One demo step: a TCK pulse, then a prog_clk pulse. */
  Tap.prototype.step = function (tms, tdi) {
    var out = this.clock(tms, tdi);
    this.progClock();
    return out;
  };

  /* TMS/TDI for loading `cells` (index r*7+c). Bottom row goes first, it gets pushed furthest. */
  Tap.loadSequence = function (cells) {
    var seq = [], i, r, c;
    function p(tms, tdi, phase) { seq.push({ tms: tms, tdi: tdi || 0, phase: phase }); }
    for (i = 0; i < 5; i++) p(1, 0, 'reset');
    p(0, 0, 'idle');
    p(1, 0, 'toIR'); p(1, 0, 'toIR'); p(0, 0, 'toIR'); p(0, 0, 'toIR');
    for (i = 0; i < IR_BITS; i++) p(i === IR_BITS - 1 ? 1 : 0, (PROGRAM >> i) & 1, 'ir');
    p(1, 0, 'update'); /* Exit1-IR -> Update-IR */
    p(1, 0, 'toDR');   /* Update-IR -> Select-DR */
    p(0, 0, 'toDR'); p(0, 0, 'toDR');
    for (r = ROWS - 1; r >= 0; r--)
      for (c = 0; c < COLS; c++) p(r === 0 && c === COLS - 1 ? 1 : 0, cells[r * COLS + c], 'dr');
    p(1, 0, 'update'); p(0, 0, 'idle');
    return seq;
  };

  Tap.STATES = S; Tap.NEXT = NEXT; Tap.N = N; Tap.COLS = COLS; Tap.ROWS = ROWS;
  Tap.BYPASS = BYPASS; Tap.PROGRAM = PROGRAM; Tap.IR_BITS = IR_BITS; Tap.IR_CAPTURE = IR_CAPTURE;
  Tap.FIFO_DEPTH = FIFO_DEPTH; Tap.SYNC = SYNC;
  Tap.irName = irName;

  if (typeof module !== 'undefined' && module.exports) module.exports = Tap;
  else root.Tap = Tap;
})(this);
