/* Keshav Reddy Studios — Studio Planner: the guided tour
   Points at one real control at a time and asks you to try it. Steps with a task tick themselves off when it's done. */
const $ = s => document.querySelector(s);
const mobile = () => matchMedia("(max-width: 900px)").matches;
const field = name => [...document.querySelectorAll("#inspector .field")].find(f => { const l = f.querySelector("label"); return l && l.textContent.trim().startsWith(name); });
const button = name => [...document.querySelectorAll("#inspector button")].find(b => b.textContent.trim().startsWith(name));

const STEPS = [
  { t: "Welcome to your studio", d: () => `The big view is the room: the person, the lights and the camera. The small window is <b>the photo you'd get</b>. Keep an eye on it as you go.`, at: () => $("#pip"), prep: a => a.view("studio") },
  { t: "Choose what you're shooting", d: () => `Tap <b>Change</b> here for a person, a watch, perfume, jewellery or food. There are several designs of each. For the tour, we'll stay with a person.`, at: () => $("#subjectCard"), prep: a => { a.view("studio"); a.sheet("left"); } },
  { t: "Start from a preset", d: () => `Presets are lighting setups photographers use every day. They're the quickest way to begin.`, task: "Pick Rembrandt, or any other preset", at: () => $("#preset"), was: a => a.state.preset, done: (a, w) => a.state.preset && a.state.preset !== w },
  { t: "Move a light", d: () => mobile() ? `Put a finger on the light and drag it. The shadows on the face follow.` : `Press on the light and drag it. The shadows on the face follow. Hold <b>Shift</b> while dragging to raise or lower it.`, task: "Drag the key light somewhere else", prep: a => { a.view("studio"); a.focus(); }, at: a => a.label(a.key()), round: true,
    was: a => { const k = a.key(); return [k.x, k.y, k.z]; }, done: (a, w) => { const k = a.key(); return k && Math.hypot(k.x - w[0], k.y - w[1], k.z - w[2]) > .12; } },
  { t: "Make it brighter or darker", d: () => `This is the power dial of the flash. Each full step to the left is half the light.`, task: "Slide the power", prep: a => { a.pick(a.key()); a.sheet("right"); }, at: () => field("Power"), was: a => a.key().stops, done: (a, w) => Math.abs(a.key().stops - w) > .15 },
  { t: "Change the light's shape", d: () => `Big shapers, like the octabox, give soft shadows. Small ones, like the standard reflector, give hard shadows. The line below tells you what each is good for.`, task: "Choose a different modifier", prep: a => { a.pick(a.key()); a.sheet("right"); }, at: () => field("Modifier"), was: a => a.key().mod, done: (a, w) => a.key().mod !== w },
  { t: "Add another light", d: () => `You always start with one or two lights, and that's enough for most photos. Add more only when you miss something, such as a light behind to lift the person off the background.`, task: "Add a light or a reflector", prep: a => a.sheet("left"), at: () => $("#palette"), was: a => a.state.lights.length, done: (a, w) => a.state.lights.length > w },
  { t: "Look through the camera", d: () => `<b>Studio</b> shows the room, <b>Top</b> is the floor plan, and <b>Camera</b> is your photo, full size.`, task: "Switch to Camera", at: () => $("#tabs"), prep: a => a.view("studio"), done: a => a.viewMode === "camera" },
  { t: "Get the brightness right", d: () => `The planner has a light meter. One press sets the aperture and ISO so the photo is neither too dark nor too bright. Do this again whenever you change the lights.`, task: "Press Match exposure", prep: a => { a.pick(null); a.sheet("right"); }, at: () => button("Match exposure"), click: true },
  { t: "Copy the light of a photo you like", d: () => `Upload any studio photo and the planner works out a similar setup with one or two lights. The photo never leaves your device.`, at: () => $("#match") },
  { t: "Take it to the studio", d: () => `Export saves the photo, a floor plan and a <b>shoot sheet</b> with every light's position and power, ready to follow on set.`, at: () => $("#export") },
];

let on = null;
export function endTour() { if (!on) return; clearInterval(on.timer); removeEventListener("resize", on.place); on.root.remove(); on = null; }
/* a: what the planner lets the tour see and do; finish(how): "keep", "mine" or "lesson" */
export function startTour(a, finish) {
  endTour();
  const root = document.createElement("div"); root.id = "tour"; root.innerHTML = `<div class="ring"></div><section class="card" role="dialog" aria-label="Guided tour" aria-live="polite"></section>`; document.body.appendChild(root);
  const ring = root.firstChild, card = root.lastChild; let i = 0, was, ok = false, spot = null;
  const target = () => { const s = STEPS[i]; return s && s.at ? s.at(a) : null; };
  const place = () => {
    const el = target(), b = el && el.getBoundingClientRect(), s = STEPS[i], W = innerWidth, H = innerHeight, cw = card.offsetWidth, ch = card.offsetHeight, gap = 16;
    const away = !!document.querySelector("dialog[open]"); root.classList.toggle("away", away);
    if (!b || !b.width) { ring.style.opacity = 0; if (!mobile()) Object.assign(card.style, { left: (W - cw) / 2 + "px", top: (H - ch) / 2 + "px", bottom: "auto" }); else Object.assign(card.style, { left: "10px", top: "62px", bottom: "auto" }); return; }
    const p = s.round ? 26 : 6, r = { l: Math.max(2, b.left - p), t: Math.max(2, b.top - p), r: Math.min(W - 2, b.right + p), b: Math.min(H - 2, b.bottom + (s.round ? 64 : p)) };
    Object.assign(ring.style, { opacity: 1, left: r.l + "px", top: r.t + "px", width: r.r - r.l + "px", height: r.b - r.t + "px", borderRadius: s.round ? "40px" : "12px" });
    if (mobile()) { const low = (r.t + r.b) / 2 > H * .5; Object.assign(card.style, { left: "10px", top: low ? Math.max(58, r.t - ch - 12) + "px" : "auto", bottom: low ? "auto" : "calc(10px + env(safe-area-inset-bottom))" }); return; }
    if (s.round) { Object.assign(card.style, { left: W - cw - 8 + "px", top: "64px", bottom: "auto" }); return; }   // keep the studio and the photo clear
    const fits = [[r.r + gap, r.t], [r.l - gap - cw, r.t], [r.l, r.b + gap], [r.l, r.t - gap - ch]].find(([x, y], k) => k < 2 ? x >= 8 && x + cw <= W - 8 : y >= 8 && y + ch <= H - 8) || [(W - cw) / 2, (H - ch) / 2];
    Object.assign(card.style, { left: Math.max(8, Math.min(W - cw - 8, fits[0])) + "px", top: Math.max(8, Math.min(H - ch - 8, fits[1])) + "px", bottom: "auto" });
  };
  const watch = () => {
    place(); const s = STEPS[i]; if (!s || !s.task || ok) return;
    let d = false; try { d = s.click ? spot && spot.hit : s.done(a, was); } catch (e) {}
    if (d) { ok = true; card.classList.add("ok"); const t = card.querySelector(".task"); if (t) t.lastChild.textContent = "Done, nicely!"; }
  };
  const show = n => {
    i = n; ok = false; card.classList.remove("ok"); root.classList.toggle("clear", !!STEPS[i].round); const s = STEPS[i], last = i === STEPS.length - 1;
    if (s.prep) s.prep(a);
    was = s.was ? s.was(a) : null; spot = { hit: false };
    card.innerHTML = `<div class="n"><span>${i + 1} of ${STEPS.length}</span><button class="x" title="Leave the tour" aria-label="Leave the tour">✕</button></div><b class="h">${s.t}</b><p>${s.d()}</p>${s.task ? `<div class="task"><i></i><span>Try it: ${s.task.toLowerCase().replace("rembrandt", "Rembrandt").replace("camera", s.task.includes("Camera") ? "Camera" : "camera").replace("match exposure", "Match exposure")}</span></div>` : ""}
      <div class="row"><button class="btn back"${i ? "" : " disabled"}>Back</button><button class="btn primary next">${last ? "Finish" : "Next"}</button></div>`;
    card.querySelector(".x").onclick = () => { endTour(); finish("mine"); };
    card.querySelector(".back").onclick = () => show(i - 1);
    card.querySelector(".next").onclick = () => last ? end() : show(i + 1);
    const go = () => { const el = target(); if (el && !s.round && el.scrollIntoView && el.closest("aside")) el.scrollIntoView({ block: "center" }); if (s.click && el) el.addEventListener("click", () => { spot.hit = true; }, { once: true }); place(); };
    requestAnimationFrame ? setTimeout(go, 60) : go(); place();
  };
  const end = () => {
    i = STEPS.length; place();
    card.innerHTML = `<div class="n"><span>Tour finished</span></div><b class="h">You know your way round</b><p>Next, try the short lesson: it builds a portrait one light at a time and shows what each light does.</p>
      <div class="row col"><button class="btn primary" data-f="lesson">Start the lighting lesson</button><button class="btn" data-f="keep">Keep playing with this setup</button>${a.hadScene ? '<button class="btn" data-f="mine">Bring my own setup back</button>' : ""}</div>`;
    card.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { endTour(); finish(b.dataset.f); }); place();
  };
  on = { root, place, timer: setInterval(watch, 150) }; addEventListener("resize", place); show(0);
}
