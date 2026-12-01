# Design rationale

## Concept: the mask set

A chip is drawn as a stack of layers, and every layout editor shows those layers the same way: flat colour, hatch and stipple fills, Manhattan geometry. That is the visual language of this site. Each project owns one layer colour and one fill pattern. The hero is a die floorplan that doubles as the site map, and as you scroll it tilts and pulls apart into its layer stack.

The two themes are the two rooms a mask lives in:

- **Dark field** (dark theme): deep petrol, like looking down a microscope.
- **Yellow room** (light theme): the amber light of a lithography bay. A full yellow field, not white.

## Palette

| Role | Dark field | Yellow room |
| --- | --- | --- |
| Field | `#0C2A31` petrol | `#F0E2A0` resist yellow |
| Deep field | `#081F25` | `#E6D588` |
| Ink | `#F2EBD9` bone | `#0E2A31` petrol |
| OrbitalDebris layer, dots | `#86D8E8` ice | `#0C6A8A` |
| FPGA chiplet layer, columns | `#EDB94C` gold | `#8F5A00` |
| LED matrix layer, diagonal hatch | `#F4694C` rubylith | `#BF2E1A` |
| GFlipFlops layer, scanlines | `#9FE08A` phosphor | `#1F6F38` |

Rubylith is the red film early IC masks were cut from. Gold is bond wire. Phosphor green is the VGA project. Ice is the night-sky video.

## Type

- **Fraunces** (display). Set light at its largest optical size, so the thin strokes read like traces. Each project title uses a different corner of the variable axes: light roman, wonky italic, heavy and soft.
- **Instrument Sans** (text). Quiet, slightly narrow, stays out of the way.
- **Martian Mono**, condensed (data only). Numbers, signal names, units. Never used for decoration.

All three are self-hosted variable fonts. No Inter, no system stack.

## Sections

1. **Hero.** Name at poster scale. The die on the right is the navigation. Load sequence: pads, then blocks placed, then routes drawn.
2. **About.** One large paragraph beside the die while it explodes into layers.
3. **OrbitalDebris.** Full-bleed video frame with a raster line labelling blobs in one pass (marked as an illustration). Numbered pipeline, because it is a real sequence. Results as a timing diagram of the 33.3 ms frame budget, drawn to scale.
4. **ASIC Hardware for a Custom FPGA Chiplet.** An engineering drawing sheet with zone marks. Fabric columns load one at a time, then clear. Status flag: in progress. Tape-out shown as the final step, not done.
5. **JTAG LED matrix.** The jewel: a steppable 1149.1 TAP wired to a 7x7 grid, with live waveforms. Flow tracker shows place and route and tape-out as not done.
6. **GFlipFlops.** Heavy soft type, a pixel "VGA" sketch of the beat visualiser, and a floorplan that shows what was mine, mine in part (control FSM, ALU tests, parts of the datapath and register file), team, or never integrated.
7. **Teaching.** One sentence, five marks.
8. **Toolbox.** A process cross-section. Each layer is a category.
9. **Contact.** The email address as the headline.

## The interactive moment

A working TAP controller. Clock it by hand with TMS 0 or 1, set TDI, watch TCK/TMS/TDI/TDO scroll. Draw a pattern on the LEDs and press load: it resets the TAP, shifts PROGRAM into the IR, then shifts 49 bits as seven 7-bit words. Each word crosses the async FIFO and one gated prog_clk pulse shifts all seven column chains at once, so the pattern fills a row at a time. The state machine is the standard one and is covered by `tests/tap.test.js` (262 checks). The IR width, opcode, FIFO depth and synchronizer delay are demo choices and are labelled as such on the page.

## Critique: would this look like any other developer portfolio?

First draft answer: partly yes. A dark page, a serif headline, mono captions, and project cards is the current default. Changes made:

- **No near-black, no white.** Both themes are fully coloured fields. The light theme is yellow, which almost nobody ships.
- **No cards.** Projects are full sections with different compositions. The only repeated device is the title block, taken from engineering drawings, because it carries real metadata.
- **Fill patterns instead of gradients.** Hatch and stipple do the decorative work, and they mean something: one pattern per project, reused in the die, the charts, and the floorplans.
- **Mono only for data.** No tracked-out caps eyebrows, no "01 / 02 / 03" unless the content is a sequence.
- **Charts are drawn to scale** and built from the page's own numbers, so they are information, not ornament.
- **Motion is spent in two places:** the load sequence and the exploding die. Illustrations run when on screen. Text never waits for a scroll trigger.