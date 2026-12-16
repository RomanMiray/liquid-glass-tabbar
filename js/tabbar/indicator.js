import { EDGE_GAP, INDICATOR_HEIGHT, PILL_OUT, PILL_EXTRA_W, SCALE_TRANSITION } from "./config.js";

const STRETCH_MAX = 12;
const STRETCH_RANGE = 80;

const OUT_MAX = 6;
const OUT_RANGE = 80;

const LIFT_UP = 7;
const LIFT_DOWN = 6;
const LIFT_RANGE = 90;

export function createIndicator(panel, tabs) {
  if (getComputedStyle(panel).position === "static") {
    panel.style.position = "relative";
  }

  const el = document.createElement("div");
  el.className = "tabbar-indicator";
  panel.insertBefore(el, panel.firstChild);

  const indicator = {
    el,
    panel,
    width: 0,
    height: 0,

    setLift(dy) {
      const l = dy < 0
        ? LIFT_UP * Math.tanh(-dy / LIFT_RANGE)
        : -LIFT_DOWN * Math.tanh(dy / LIFT_RANGE);
      this.panel.style.setProperty("--lift", l.toFixed(2) + "px");
    },

    setStretch(s) {
      const w = this.panel.offsetWidth || 1;
      this.panel.style.setProperty("--sx", (1 + Math.abs(s) / w).toFixed(4));
      this.panel.style.setProperty("--stx", s.toFixed(2) + "px");
    },

    scale() {
      return this.panel.getBoundingClientRect().width / this.panel.offsetWidth || 1;
    },

    measure() {
      const s = this.scale();
      this.width = Math.max(...tabs.map(btn => btn.getBoundingClientRect().width / s));
      this.height = INDICATOR_HEIGHT;
      el.style.width = this.width + "px";
      el.style.height = this.height + "px";

      const grow = parseFloat(getComputedStyle(this.panel).getPropertyValue("--tabbar-grow")) || 1;
      el.style.setProperty("--gx", ((this.width + PILL_EXTRA_W / grow) / this.width).toFixed(3));
      el.style.setProperty("--gy", ((this.panel.offsetHeight + (2 * PILL_OUT) / grow) / this.height).toFixed(3));
    },

    setInstant(instant) {
      el.style.transition = instant ? "translate 0s, " + SCALE_TRANSITION : "";
    },

    toLocalX(clientX) {
      const r = this.panel.getBoundingClientRect();
      const s = r.width / this.panel.offsetWidth || 1;
      return (clientX - r.left) / s - this.panel.clientLeft;
    },

    clampX(x) {
      const max = this.panel.clientWidth - this.width - EDGE_GAP;
      return Math.min(Math.max(x, EDGE_GAP), max);
    },

    moveToX(clientX) {
      const raw = this.toLocalX(clientX) - this.width / 2;
      const x = this.clampX(raw);
      const over = raw - x;
      const s = STRETCH_MAX * Math.tanh(over / STRETCH_RANGE);
      this.setStretch(s);
      const out = OUT_MAX * Math.tanh(over / OUT_RANGE);
      el.style.setProperty("--x", (x + out) + "px");
    },

    moveToButton(btn, instant = false) {
      if (!btn) return;
      this.setInstant(instant);
      const r = btn.getBoundingClientRect();
      const centerX = this.toLocalX(r.left + r.width / 2);
      el.style.setProperty("--x", this.clampX(centerX - this.width / 2) + "px");
      if (instant) {
        void el.offsetWidth;
        this.setInstant(false);
      }
    },
  };

  indicator.measure();
  return indicator;
}