# Portfolio content: Adam Welsh

Source of truth. Use only what is here. Anything marked TODO is unknown, so leave a TODO in the code.

## Identity
- Name: Adam Welsh
- Senior Computer Engineering student, University of Utah. BS/MS (4+1), graduating May 2027.
- Focus: digital design, verification, FPGA and ASIC frontend.
- From Las Vegas, living in Salt Lake City. Wants to stay in Utah or on the West Coast.
- Eagle Scout. Plays guitar and drums. Climbs and runs. (Optional, light touch only.)
- Teaching: TA for 5 courses, 3 of them lab sections, including the ECE Junior Seminar.
- GitHub: https://github.com/adamhw27
- Email: adamhwelsh04@gmail.com
- LinkedIn: https://www.linkedin.com/in/adam-welsh-39489a329/
- Resume link: /Users/adamwelsh/Desktop/Resume/current/Resume_AdamWelsh.pdf
- Headshot: TODO (do not use a stock photo)

## Project 1: OrbitalDebris (capstone, team of 3)
An FPGA pipeline that detects and tracks orbital debris in 1080p30 video.
Target: Digilent Genesys ZU (Zynq UltraScale+ XCZU5EV). Tools: Vivado/Vitis 2025.2, SystemVerilog, bare-metal C on the ARM Cortex-A53, Verilator, Python golden models.

Pipeline blocks (all running on the board):
1. HDMI capture (RX, video PHY). Built by teammate Anthony Bolda (credit him; no need to mention board bring-up).
2. Binarise + single-pass connected-component labelling + centroid accumulation (PL). Verified against the golden model. Built by Adam.
3. PL-to-PS handoff (BRAM + interrupt). Adam.
4. Classification (Hungarian + GESD, on the PS). Matches the MATLAB baseline. Adam.
5. Tracking + UART telemetry. Adam.

What Adam built: the centroiding hardware and its verification setup; the block design and board bring-up scripts; all ARM software (classifier, tracker, telemetry, timing); the evaluation (accuracy vs MATLAB, timing, resource and power reports).

Measured results (Run 9, 1080p30, 12.4-minute run):
- True positive rate 0.975, true negative rate 0.991
- 95.9% of observations tagged with a track
- Centroiding block: 4,468 LUTs (3.8% of device), about 34 mW, timing met (WNS +1.5 ns at 75 MHz)
- Same centroiding in software: 30.2 ms per frame on the A53, which is 91% of the frame budget
- Known limit: 7.3% of frames drop in busy scenes because classification runs too long

Public repo: TODO (do not link anything unless confirmed)

## Project 2: Chiplet FPGA Programmer (undergraduate research, LNIS lab, University of Utah)
Goal: a custom embedded-FPGA chiplet that can host a RISC-V core (PicoRV32) inside a chiplet-based SoC, programmed over standard JTAG.

What Adam owns: the Programming Management Unit (PMU), the JTAG-to-fabric programmer.
- IEEE 1149.1 TAP
- Clock-domain-crossing FIFO
- Gated per-column configuration clocks
- BRAM preload
- Reset-clear of the fabric
Verification Adam built: unit testbenches with mutation testing; full-fabric tests that check every configuration flop; a bitstream assembler and converters; a parameterized flow for new fabric sizes and SoCs.

Status: RTL complete and synthesized. Full-fabric loads and BRAM preload pass at multiple fabric sizes. The synthesized PMU netlist passes the same tests. An end-to-end PicoRV32 SoC test is in progress. Label it IN PROGRESS.
Tools: Verilog/SystemVerilog, Questa/ModelSim, Verilator, Synopsys DC, OpenFPGA, Python. Planned board target: Trenz Zynq UltraScale+.
Repo: private. Do not link.

## Project 3: JTAG-Controlled LED Matrix Programmer (ECE 5710 Digital VLSI final project, solo)
A JTAG port loads a 7x7 grid of configuration flip-flops that drive 49 LEDs. It mimics how a custom FPGA loads its configuration through parallel scan chains. Chip-level, 180 nm standard-cell flow.

Done: RTL and a self-checking chip testbench (433 checks, 0 errors). Synthesis with timing met. The gate-level netlist passes the same tests, with zero delay and with SDF delays (400 checks, 0 errors).
Not done: place & route and the mock tape-out. Show these as NOT DONE; do not imply a layout exists.
Results: 843 cells. 100 ns clocks (tck, prog_clk), worst slack about 39 ns. The cell library has no latch, so the clock gate is built from a falling-edge flop plus an AND gate.
Process notes: flow scripts started from the course template; the design, RTL, and testbench are Adam's.
Tools: Verilog/SystemVerilog, Questa, Cadence Genus, 180 nm standard cells.
Repo: private. Do not link. Do not publish any power number (unverified).

## Project 4: GFlipFlops, a custom 16-bit CPU on FPGA (ECE 3710 Computer Design Lab, team of 4)
GFlipFlops — A custom 16-bit processor and hardware system on FPGA
ECE 3710: Computer Design Lab · Verilog · Intel Quartus · DE10-Standard (Cyclone V)

A semester-long team project to design a working 16-bit CPU from the ground up and build a hardware system around it on an FPGA. The processor implements a custom CR16-like instruction set, runs programs out of block RAM, drives a VGA display, and plays audio through the board's codec.

What I owned

VGA graphics module (entire subsystem): Designed and built the full VGA pipeline — the controller and the glyph/tile renderer that draws the on-screen graphics in sync with system state. This module produced the complete visible output of the team's final demo: an audio-driven beat visualizer with an arrow stepping across on-screen beat markers in real time.
Control FSM — branching, jumping, and memory instructions: Implemented the control logic for conditional branches, jumps, and load/store memory operations in the CPU's finite state machine — the decode-and-sequence logic that turns those opcodes into the correct datapath control signals each cycle.
ALU verification: Wrote the testbenches that validated the ALU across its operations, catching datapath bugs in simulation before hardware bring-up.

Project context (team of 4)
The broader system — the CPU datapath and register file, a two-pass Python assembler with pseudo-instruction and label support, and an I²C/I²S audio-codec driver — was built collaboratively. My work sat at the center of both the control path (getting branches, jumps, and memory access to execute correctly) and the entire display path.

Honest scope note: The team also designed a PS/2 keyboard input path and wrote it into the RTL, intended to drive the on-screen cursor, but we weren't able to integrate it end-to-end — so the final demo used push-button control instead.
Public repo: https://github.com/adamhw27/GFlipFlops

## Do not publish
- Anything TSMC: cell or library names, process node names, paths, SDF files, synthesis reports (under NDA).
- LNIS: unpublished results, die-size decisions, partner universities, teammates' names, and bugs found in teammates' work. Adam must confirm with his PI before this goes public.
- Draper Laboratory work: omit entirely for now.
- Private repo links (VLSI project, LNIS).
- Any unverified number (for example the VLSI power figure).

## Tone
Confident, plain, specific. Short sentences. No buzzwords, no "passionate about", no em-dash asides.
