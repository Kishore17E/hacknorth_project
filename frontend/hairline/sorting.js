/**
 * Sorting: a grievance cell's desk with six in-trays, one for each city department.
 * The trays sit in two rows of three. Each holds a stack of petition slips, the stacks at different heights. The
 * tray under the pointer lifts its top slip clear; the slips in the trays beside it
 * rise a little, less the farther they are, staggered outwards on the 700ms lift curve.
 * The read-out names the department. The slider is the lift, in world units.
 *
 * The pattern: discrete items, as Riffle. The hit test puts the pointer on each tray's RESTING
 * stack top, so a lifting slip cannot flip the choice.
 */
const {
  Cam, clamp, facing, fit, unproj, hull, open, poly, proj, prism, put, rings, ringAt, rrect, run, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, reflect, register, solid,
} = HL;

const DEPTS = ["water", "roads", "electricity", "sanitation", "health", "police"];
const STACK = [4, 7, 3, 5, 6, 2]; // slips in each tray at rest: an uneven desk, never a flat row
const N = 6, TW = 42, TD = 52, GAP = 10, WH = 10, WR = 5, WT = 2, SLIP = 3, PAD = 4;
const FALL = [1, 0.3, 0.1]; // the lift falls off with distance from the tray chosen (in trays, across the desk), then holds at a floor

/** A run of points ordered left to right on screen. */
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

/** Tray i's footprint: two rows of three, as trays sit on a desk. */
const box = (i) => { const x0 = (i % 3) * (TW + GAP), y0 = Math.floor(i / 3) * (TD + GAP); return [x0, y0, x0 + TW, y0 + TD]; };
/** Paint order: far corner first, by the footprint's centre x + y. */
const ORDER = [0, 1, 2, 3, 4, 5].sort((a, b) => { const A = box(a), B = box(b); return A[0] + A[1] - (B[0] + B[1]); });

/** One open in-tray: `far` is painted before its slips, `near` after them. */
function tray(P, front, i) {
  const [x0, y0, x1, y1] = box(i);
  const outer = rrect(x0, y0, x1, y1, WR, 5), inner = rrect(x0 + WT, y0 + WT, x1 - WT, y1 - WT, WR - WT, 5);
  const far = [
    [poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, WH)))), "sil"],
    [poly(ringAt(P, inner, WH)), "nf"],
    [open(ringAt(P, run(inner, (q) => !front(q)), 1.6)), "nf lo"],
  ];
  const iF = LR(ringAt(P, run(inner, front), WH)), oT = LR(ringAt(P, run(outer, front), WH)), oB = LR(ringAt(P, run(outer, front), 0));
  // a label holder on the tray's front: an empty frame, the way a real desk tray carries one
  const mx = (x0 + x1) / 2, onFront = (r) => r.map((q) => P(mx + q.u, y1, q.v));
  const near = [
    [poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), "fo"],
    [open(oT), "nf lo"],
    [open(iF), "nf"],
    [open([oT[0], ...oB, oT[oT.length - 1]]), "nf sil"],
    [poly(onFront(rrect(-7, 3.2, 7, 7.8, 1.4, 4))), "nf lo"],
  ];
  return { outer, far, near };
}

/** The slip lying on top of tray i's stack, raised by `lift`: a thin plate with four ruled lines, its petition text. */
function slip(P, front, i, lift) {
  const [x0, y0, x1, y1] = box(i), z0 = STACK[i] * SLIP + lift;
  const [ring, inner] = rings(x0 + PAD - 0.6, y0 + PAD - 0.6, x1 - PAD + 0.6, y1 - PAD + 0.6, 1.6, 1);
  const p = prism(P, front, ring, inner, z0, z0 + 1.1), zt = z0 + 1.1;
  const lines = [10, 17, 24, 31, 38].map((v, k) => seg(P(x0 + PAD + 4, y0 + PAD + v, zt), P(x1 - PAD - (k === 4 ? 14 : 4), y0 + PAD + v, zt))).join("");
  return { p, lines };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;

  // Fitted to the desk with the tallest stack's slip at the slider's highest lift, so nothing leaves the frame.
  const C = Cam(45, 0.5, 1.72);
  const X = 3 * TW + 2 * GAP, Y = 2 * TD + GAP, b1 = box(1);
  fit(C, [[0, 0, 0], [X, Y, 0], [X, 0, 0], [0, Y, 0], [b1[0], b1[1], STACK[1] * SLIP + 34], [b1[2], b1[1], STACK[1] * SLIP + 34]], 200, 168);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const trays = [];
  for (const i of ORDER) {
    const t = tray(P, front, i);
    const grp = mk("g", {}, g);
    if (i === 3) reflect(svg, grp, P, front, t.outer, 0, 10);
    for (const [d, cls] of t.far) mk("path", { d, class: cls }, grp);
    // the stack under the top slip: one solid, its slips marked as dim lines along the faces you can see
    const [x0, y0, x1, y1] = box(i), [ring, inner] = rings(x0 + PAD, y0 + PAD, x1 - PAD, y1 - PAD, 1.4, 0.8);
    const h = Math.max(STACK[i] - 1, 0.6) * SLIP;
    put(solid(grp), prism(P, front, ring, inner, 0.6, h));
    const edges = [];
    for (let k = 1; k < STACK[i] - 1; k++) edges.push(open(ringAt(P, run(ring, front), k * SLIP)));
    mk("path", { d: edges.join(""), class: "nf lo" }, grp);
    const s = solid(grp), lines = mk("path", { class: "nf lo" }, grp);
    for (const [d, cls] of t.near) mk("path", { d, class: cls }, grp);
    trays[i] = { s, lines, z: tween(0), last: NaN };
  }

  // The hit test puts the pointer on each tray's RESTING stack top, which never moves, and takes
  // the tray that holds it nearest its middle.
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < N; i++) {
      const [x0, y0, x1, y1] = box(i), [wx, wy] = unproj(C, sx, sy, STACK[i] * SLIP);
      const u = Math.abs(wx - (x0 + x1) / 2) / (TW / 2 + GAP / 2), v = Math.abs(wy - (y0 + y1) / 2) / (TD / 2 + GAP / 2), d = Math.max(u, v);
      if (d <= 1 && d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function draw(i, lift) {
    const t = trays[i];
    if (lift === t.last) return;
    t.last = lift;
    const q = slip(P, front, i, lift);
    put(t.s, q.p);
    t.lines.setAttribute("d", q.lines);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    trays.forEach((t, i) => { draw(i, tval(t.z, now)); if (!tdone(t.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // At rest the busiest tray's slip is bright: the eye starts where most petitions wait.
  const REST = STACK.indexOf(Math.max(...STACK));
  let act = null;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act ?? REST;
    act = a;
    trays.forEach((t, i) => {
      const d = Math.abs((i % 3) - (from % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(from / 3)), lift = a < 0 ? 0 : reach * FALL[clamp(d, 0, FALL.length - 1)];
      tset(t.z, lift, now, d * 40);
      t.s.sil.classList.toggle("hi", a < 0 ? i === REST : i === a);
    });
    read.textContent = a < 0 ? "rest" : DEPTS[a];
    B.wake();
  }
  setActive(-1);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { reach = v; if (act !== null && act >= 0) { const a = act; act = null; setActive(a); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sorting",
  means: "Six in-trays of petition slips on a grievance desk: the tray under the pointer lifts its top slip out.",
  rules: [1, 2, 5, 10],
  range: [12, 20, 30],
  tour: [[170, 130], [270, 170], [150, 205], null],
  mount,
});
