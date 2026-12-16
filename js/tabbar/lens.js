const CA = {
  blue:     { edge: 2.0, deadZone: 0.0,  curve: 1.1 },
  red:      { edge: 1.3, deadZone: 0.24, curve: 1.3 },
  blueText: { edge: 2.0, deadZone: 0.0,  curve: 0.9 },
};

const NEAR_SHIFT = 0.45;
const FAR_SHIFT = 1.0;
const RIM_FROM = 0.1;
const RIM_TO = 0.7;
const BLUE_RIM_FROM = 0.0;
const BLUE_RIM_TO = 0.3;
const FRINGE_COLORS = {
  b: [0, 0, 1],
  r: [1, 0, 0],
  c: [0.25, 0.85, 1],
  o: [1, 0.6, 0.1],
};

const smooth = (a, b, v) => {
  const x = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

const addLightFilters = () => {
  if (document.getElementById("ch-c")) return;
  const filters = Object.entries(FRINGE_COLORS).map(([id, [r, g, b]]) => `
    <filter id="ch-${id}" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  0 0 0 1 0"/>
    </filter>`).join("");
  document.body.insertAdjacentHTML("beforeend",
    `<svg width="0" height="0" aria-hidden="true" style="position:absolute">${filters}</svg>`);
};

const CA_IN = 80;
const CA_OUT = 90;

const GLIDE_BOOST = 0.6;
const GLIDE_TAU = 60;

const CIRCLE_RED = 0.7;
const CIRCLE_CA = { x: 1.3, y: 1.3, k: 1.3 };

const LABEL_CA = { x: 1.2, y: 1.2, alpha: 0.55 };
const ICON_CA = { x: 1.0, y: 1.0, alpha: 0.75 };

const fringe = (t, p) => {
  const a = Math.min(1, Math.abs(t));
  const k = Math.max(0, (a - p.deadZone) / (1 - p.deadZone));
  return Math.sign(t) * p.edge * Math.pow(k, p.curve);
};

export function initLens(tabbar, indicatorEl) {
  addLightFilters();

  const lens = document.createElement("div");
  lens.className = "tabbar-lens";
  lens.setAttribute("aria-hidden", "true");
  lens.inert = true;

  const zoom = document.createElement("div");
  zoom.className = "lens-zoom";
  lens.appendChild(zoom);
  indicatorEl.appendChild(lens);

  const OBJ = ".tabbar-icon, .tabbar-label";

  const makeTrack = (cls, src) => {
    const track = document.createElement("div");
    track.className = `lens-track ${cls}`;
    track.append(...src.map(el => el.cloneNode(true)));
    return track;
  };

  let layers = [];
  const makeLayer = (color, src, centers) => {
    const layer = document.createElement("div");
    layer.className = `lens-ca lens-ca-${color}`;
    const track = makeTrack("", src);
    layer.append(track);
    const items = [...track.querySelectorAll(OBJ)].map((el, i) => ({
      el,
      cx: centers[i],
      k: (color === "r" || color === "o") && el.classList.contains("tabbar-icon-main") ? CIRCLE_RED : 1,
      circle: el.classList.contains("tabbar-icon-main"),
      label: el.classList.contains("tabbar-label"),
    }));
    layers.push({ color, items });
    return layer;
  };

  let halfW = 50;
  let zoomK = 1;

  // Pixel snapping keeps colored copies aligned with the original text and icons.
  let unitX = 0.5;
  let unitY = 0.5;
  const snapX = (v) => Math.round(v / unitX) * unitX;
  const snapY = (v) => Math.round(v / unitY) * unitY;

  const build = () => {
    const src = [...tabbar.children].filter(el => !el.classList.contains("tabbar-indicator"));

    tabbar.querySelectorAll(":scope > .tabbar-btn").forEach((b) => {
      b.style.setProperty("--bx", b.offsetLeft + "px");
      b.style.setProperty("--bt", b.offsetTop + "px");
    });
    tabbar.style.setProperty("--th", tabbar.clientHeight + "px");

    const centers = src
      .flatMap(btn => [...btn.querySelectorAll(OBJ)])
      .map(el => el.closest(".tabbar-btn").offsetLeft + el.offsetLeft + el.offsetWidth / 2);

    layers = [];
    zoom.replaceChildren(
      ...["b", "r", "c", "o"].map(color => makeLayer(color, src, centers)),
      makeTrack("lens-main", src),
    );

    zoomK = parseFloat(getComputedStyle(lens).getPropertyValue("--zoom")) || 1;
    const gx = parseFloat(indicatorEl.style.getPropertyValue("--gx")) || 1;
    halfW = (indicatorEl.offsetWidth * gx) / zoomK / 2;

    const mainIcon = tabbar.querySelector(":scope > .tabbar-main .tabbar-icon-main");
    if (mainIcon) {
      const btn = mainIcon.closest(".tabbar-btn");
      tabbar.style.setProperty("--ct", (btn.offsetTop + mainIcon.offsetTop) + "px");
    }
  };

  let center = 0;
  let strength = 0;
  let glideS = 0;
  let str = 0;
  let lastT = 0;

  const applyCA = () => {
    for (const { color, items } of layers) {
      const blue = color === "b" || color === "c";
      const deep = color === "b" || color === "r";
      for (const { el, cx, k, circle, label } of items) {
        const p = blue ? (label ? CA.blueText : CA.blue) : CA.red;
        const t = (cx - center) / halfW;
        const d = fringe(t, p) * k * str;
        const rim = blue
          ? smooth(BLUE_RIM_FROM, BLUE_RIM_TO, Math.abs(t))
          : smooth(RIM_FROM, RIM_TO, Math.abs(t));
        const step = deep ? NEAR_SHIFT + (FAR_SHIFT - NEAR_SHIFT) * rim : NEAR_SHIFT;
        const vis = deep ? rim : 1;
        const s = Math.max(-1, Math.min(1, t / 0.15));
        const side = s - 1 + Math.abs(s);

        if (circle) {
          const dd = d * CIRCLE_CA.k;
          const bx = CIRCLE_CA.x * side * str;
          const x = snapX((blue ? dd + bx : -(dd + bx)) * step);
          const y = snapY((blue ? CIRCLE_CA.y : -CIRCLE_CA.y) * str * step);
          el.style.opacity = vis.toFixed(2);
          el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
          el.style.setProperty("--dx", x.toFixed(2) + "px");
          el.style.setProperty("--dy", y.toFixed(2) + "px");
          continue;
        }

        const base = label ? LABEL_CA : ICON_CA;
        const near = Math.min(1, Math.abs(d) / p.edge);
        const ramp = label ? near : Math.min(1, near * 3);
        const bx = base.x * side * str;
        const x = snapX((blue ? d + bx : -(d + bx)) * step);
        const y = snapY((blue ? base.y : -base.y) * str * step);
        el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
        el.style.opacity = Math.min(1, (base.alpha + (1 - base.alpha) * ramp) * str * vis).toFixed(2);
      }
    }
  };

  let raf = 0;
  const loop = (t = performance.now()) => {
    const on = indicatorEl.classList.contains("is-dragging");
    const dt = Math.min(48, lastT ? t - lastT : 16);
    lastT = t;
    strength += ((on ? 1 : 0) - strength) * (1 - Math.exp(-dt / (on ? CA_IN : CA_OUT)));
    const g = on ? (parseFloat(indicatorEl.style.getPropertyValue("--glide")) || 0) : 0;
    glideS += (g - glideS) * (1 - Math.exp(-dt / GLIDE_TAU));
    str = strength * (1 + GLIDE_BOOST * glideS);

    if (!on && strength < 0.02) {
      raf = 0;
      lastT = 0;
      strength = 0;
      glideS = 0;
      str = 0;
      for (const p of ["--lx", "--ly", "--hl", "--hw"]) tabbar.style.removeProperty(p);
      return;
    }

    const r = indicatorEl.getBoundingClientRect();
    const tr = tabbar.getBoundingClientRect();
    const sc = tr.width / tabbar.offsetWidth || 1;
    const localCx = ((r.left + r.width / 2) - tr.left) / sc - tabbar.clientLeft;
    center = localCx;

    const scy = tr.height / tabbar.offsetHeight || 1;
    const dpr = window.devicePixelRatio || 1;
    unitX = 1 / (dpr * sc * zoomK);
    unitY = 1 / (dpr * scy * zoomK);
    const lift = ((tr.top + tr.height / 2) - (r.top + r.height / 2)) / scy;
    tabbar.style.setProperty("--ly", lift.toFixed(2) + "px");

    tabbar.style.setProperty("--lx", (localCx - indicatorEl.offsetWidth / 2).toFixed(2) + "px");
    tabbar.style.setProperty("--hl", (localCx - r.width / sc / 2).toFixed(2) + "px");
    tabbar.style.setProperty("--hw", (r.width / sc).toFixed(2) + "px");

    applyCA();
    raf = requestAnimationFrame(loop);
  };

  let queued = false;
  const onChange = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!indicatorEl.classList.contains("is-dragging")) return;
      build();
      if (!raf) loop(); else applyCA();
    });
  };
  new MutationObserver(onChange).observe(tabbar, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
}