import { FOLLOW_TAU } from "./config.js";
import { nearestTab, highlightTab } from "./helpers.js";

const MIN_PRESS = 200;
const MOVE_SLOP = 8;
const GLIDE_RANGE = 40;

export function initDrag({ tabbar, tabs, indicator, onSelect, onCommit }) {
  let dragging = false;
  let pressed = false;
  let moved = false;
  let releaseTimer = 0;
  let downT = 0;
  let hoveredTab = null;
  let downX = 0;
  let downY = 0;
  let startCenter = 0;
  let targetCenter = 0;
  let shownCenter = 0;
  let raf = 0;
  let lastT = 0;

  function grownCenter(tab) {
    const pr = tabbar.getBoundingClientRect();
    const tr = tab.getBoundingClientRect();
    const grow = parseFloat(getComputedStyle(tabbar).getPropertyValue("--tabbar-grow")) || 1;
    const cur = indicator.scale();
    const panelC = pr.left + pr.width / 2;
    return panelC + ((tr.left + tr.width / 2) - panelC) * grow / cur;
  }

  function frame(t) {
    raf = 0;
    if (!pressed) return;
    const dt = Math.min(48, t - lastT || 16);
    lastT = t;
    const k = 1 - Math.exp(-dt / FOLLOW_TAU);
    shownCenter += (targetCenter - shownCenter) * k;
    indicator.moveToX(shownCenter);

    const glide = moved ? 0 : Math.min(1, Math.abs(targetCenter - shownCenter) / GLIDE_RANGE);
    indicator.el.style.setProperty("--glide", glide.toFixed(3));

    raf = requestAnimationFrame(frame);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - downX;
    const dy = e.clientY - downY;
    if (!moved && Math.hypot(dx, dy) > MOVE_SLOP) moved = true;

    targetCenter = startCenter + dx;
    indicator.setLift(dy);

    const nearest = nearestTab(tabs, targetCenter);
    if (nearest !== hoveredTab) {
      hoveredTab = nearest;
      highlightTab(tabs, nearest);
    }
  }

  function release() {
    releaseTimer = 0;
    pressed = false;
    cancelAnimationFrame(raf);
    raf = 0;
    document.body.style.userSelect = "";
    indicator.el.classList.remove("is-dragging");
    indicator.el.style.removeProperty("--glide");
    indicator.setStretch(0);
    indicator.setLift(0);
    indicator.setInstant(false);
    onCommit(nearestTab(tabs, targetCenter));
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", endDrag);

    const finalTab = nearestTab(tabs, targetCenter);
    highlightTab(tabs, finalTab);
    onSelect?.(finalTab);

    const held = performance.now() - downT;
    if (held >= MIN_PRESS) {
      release();
      return;
    }

    indicator.setLift(0);
    targetCenter = grownCenter(finalTab);
    releaseTimer = setTimeout(release, MIN_PRESS - held);
  }

  tabbar.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".tabbar-main")) return;
    if (typeof e.button === "number" && e.button !== 0) return;

    if (releaseTimer) {
      clearTimeout(releaseTimer);
      releaseTimer = 0;
    }

    const pressedBtn = e.target.closest(".tabbar-btn:not(.tabbar-main)");
    const target = pressedBtn || nearestTab(tabs, e.clientX);

    dragging = true;
    pressed = true;
    moved = false;
    downT = performance.now();
    hoveredTab = target;
    highlightTab(tabs, target);
    document.body.style.userSelect = "none";

    downX = e.clientX;
    downY = e.clientY;

    startCenter = grownCenter(target);
    targetCenter = startCenter;

    const ir = indicator.el.getBoundingClientRect();
    shownCenter = ir.left + ir.width / 2;

    indicator.el.classList.add("is-dragging");
    indicator.setInstant(true);
    indicator.moveToX(shownCenter);

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    lastT = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  });
}