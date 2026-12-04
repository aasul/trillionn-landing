"use strict";

const header = document.querySelector(".site-header");
const hero = document.querySelector(".hero");
const run = document.querySelector(".scene-run");
const pin = run.querySelector(".scene-pin");
const jump = pin.querySelector(".jump-link");
const brief = document.querySelector("#brief-document");
const finish = document.querySelector("#complete-brief");
const scope = brief.querySelector(".scope-demo");
const scopeStatus = document.querySelector("#scope-status");
const beats = [...run.querySelectorAll(".beats li")];
const menu = document.querySelector(".mobile-nav");
const menuToggle = menu.querySelector("summary");
const cases = document.querySelector(".cases");
const caseStatus = document.querySelector("#case-status");

const listeners = new AbortController();
const { signal } = listeners;
const desktop = matchMedia("(min-width: 900px)");
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const pinWindow = matchMedia("(min-width: 900px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)");
const beatStarts = [0.15, 0.35, 0.60, 0.80];

scope.hidden = false;

function updateScope(announce = false) {
  const value = scope.querySelector(":checked").value;
  brief.dataset.scope = value;
  if (!announce) return;
  scopeStatus.textContent = value === "board"
    ? "Board planning selected. Cash runway forecast and cash flow planning added. Open question now asks for the minimum cash balance."
    : "Investor meeting selected. Showing growth scenarios, scenario analysis, and the question about revenue and cost assumptions.";
}

scope.addEventListener("change", () => updateScope(true), { signal });
updateScope();

let frame = 0;
let needsMeasure = true;
let travel = 0;
let pinTop = 0;
let headerHeight = 0;
let pinned = false;
let lastProgress = -1;
let activeBeat = -1;

function schedule(measure = false) {
  needsMeasure ||= measure;
  if (!frame) frame = requestAnimationFrame(render);
}

function measureScene() {
  headerHeight = header.offsetHeight;
  const gap = parseFloat(getComputedStyle(run).getPropertyValue("--anchor-gap"));
  pinTop = headerHeight + gap;
  const height = pin.offsetHeight;

  // a short or zoomed viewport should get the whole document in normal flow
  pinned = pinWindow.matches && CSS.supports("position", "sticky") && height <= innerHeight - pinTop - 18;
  run.classList.toggle("is-pinned", pinned);
  travel = pinned ? run.offsetHeight - height : 0;
  jump.setAttribute("href", pinned ? "#complete-brief" : "#brief-document");

  if (!travel) {
    run.classList.remove("is-complete");
    run.removeAttribute("style");
    beats[activeBeat]?.removeAttribute("data-current");
    activeBeat = -1;
    lastProgress = -1;
  }
}

function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

function drawBrief(progress) {
  if (progress === lastProgress) return;
  lastProgress = progress;
  run.classList.toggle("is-complete", progress >= .98);

  const ramp = (from, to) => clamp((progress - from) / (to - from));
  const ease = (from, to) => 1 - (1 - ramp(from, to)) ** 2;

  // draw from the current scroll position so jumping and reversing use the same frames
  const reveal = {
    progress,
    "paper-settle": ease(0, .16),
    "margin-line": .08 + .24 * ease(0, .16) + .68 * ramp(.32, .89),
    trace: ramp(.15, .29),
    note: ease(.23, .35),
    "model-row": ease(.34, .46),
    "assumptions-row": ease(.41, .53),
    "scenarios-row": ease(.48, .61),
    "first-skill": ease(.59, .71),
    "second-skill": ease(.64, .76),
    question: ease(.70, .82),
    review: ease(.81, .98)
  };
  for (const [name, value] of Object.entries(reveal)) {
    run.style.setProperty("--" + name, value.toFixed(4));
  }

  const beat = beatStarts.filter(start => progress >= start).length;
  if (beat === activeBeat) return;
  beats[activeBeat]?.removeAttribute("data-current");
  beats[beat].setAttribute("data-current", "");
  activeBeat = beat;
}

function render() {
  frame = 0;
  if (needsMeasure) {
    needsMeasure = false;
    measureScene();
  }

  const pastHero = hero.getBoundingClientRect().bottom <= headerHeight;
  const progress = travel ? clamp((pinTop - run.getBoundingClientRect().top) / travel) : 0;
  header.classList.toggle("scrolled", pastHero);

  if (travel) drawBrief(progress);
}

function closeMenu(restoreFocus = false) {
  if (!menu.open) return;
  menu.open = false;
  if (restoreFocus) menuToggle.focus({ preventScroll: true });
}

function isBriefLink() {
  return location.hash === "#complete-brief" || location.hash === "#brief-document";
}

function showBrief(focus = false) {
  (pinned ? finish : brief).scrollIntoView();
  schedule();
  if (focus) brief.focus({ preventScroll: true });
}

document.addEventListener("click", event => {
  const link = event.target.closest("a[href^='#']");
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const dest = document.getElementById(link.hash.slice(1));
  if (!dest) return;

  if (menu.contains(link)) closeMenu();
  // let the native fragment update history before moving focus
  requestAnimationFrame(() => {
    if (dest === brief || dest === finish) showBrief(true);
    else dest.focus({ preventScroll: true });
  });
}, { signal });

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.open) {
    event.preventDefault();
    closeMenu(true);
  }
}, { signal });

document.addEventListener("pointerdown", event => {
  if (menu.open && !menu.contains(event.target)) closeMenu();
}, { signal });

menu.addEventListener("focusout", event => {
  if (event.relatedTarget && !menu.contains(event.relatedTarget)) closeMenu();
}, { signal });
desktop.addEventListener("change", () => closeMenu(), { signal });

const picker = cases.querySelector(".case-choices");
const choices = [...cases.querySelectorAll(".case-button")];
const panels = choices.map(button => document.getElementById(button.getAttribute("aria-controls")));
let selected = -1;

function selectCase(index, announce = false) {
  if (index < 0 || index === selected) return;
  selected = index;
  for (const [i, button] of choices.entries()) {
    button.setAttribute("aria-pressed", String(i === selected));
    panels[i].hidden = i !== selected;
    panels[i].classList.toggle("is-entering", i === selected && announce && motion.matches);
  }
  if (announce) caseStatus.textContent = "Showing sample brief: " + panels[index].querySelector("h3").textContent;
}

function caseFromHash() {
  return panels.findIndex(panel => "#" + panel.id === location.hash);
}

picker.addEventListener("click", event => {
  const button = event.target.closest(".case-button");
  selectCase(choices.indexOf(button), true);
}, { signal });
selectCase(Math.max(0, caseFromHash()));
picker.hidden = false;
cases.classList.add("is-ready");

const revealObserver = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const el = entry.target;
    el.classList.add("is-seen");
    revealObserver.unobserve(el);
  }
}, { threshold: .16 }) : null;

if (revealObserver) {
  document.querySelectorAll("[data-reveal]").forEach(el => {
    if (motion.matches) el.classList.add("is-watched");
    revealObserver.observe(el);
  });
}

function updatePreference() {
  if (!motion.matches) document.querySelectorAll(".is-watched").forEach(el => el.classList.remove("is-watched"));
  schedule(true);
}

const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(() => schedule(true)) : null;
resizeObserver?.observe(pin);
resizeObserver?.observe(hero);
resizeObserver?.observe(header);

window.addEventListener("scroll", () => schedule(), { passive: true, signal });
window.addEventListener("resize", () => schedule(true), { passive: true, signal });
window.addEventListener("hashchange", () => {
  if (isBriefLink()) {
    showBrief();
    return;
  }
  const index = caseFromHash();
  if (index >= 0) {
    selectCase(index);
    panels[index].scrollIntoView();
  }
  schedule();
}, { signal });
window.addEventListener("pageshow", () => {
  updateScope();
  schedule(true);
}, { signal });
window.addEventListener("pagehide", event => {
  cancelAnimationFrame(frame);
  frame = 0;
  if (event.persisted) return;
  revealObserver?.disconnect();
  resizeObserver?.disconnect();
  listeners.abort();
}, { signal });
pinWindow.addEventListener("change", () => schedule(true), { signal });
motion.addEventListener("change", updatePreference, { signal });
document.fonts?.ready.then(() => {
  if (!signal.aborted) schedule(true);
});

render();

// the finish offset moves when fonts and the sticky spacer are ready
window.addEventListener("load", () => {
  if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") return;
  if (!isBriefLink()) return;
  measureScene();
  showBrief();
}, { once: true, signal });
