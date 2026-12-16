export function nearestTab(tabs, x) {
  let closest = tabs[0];
  let minDist = Infinity;
  tabs.forEach(btn => {
    const r = btn.getBoundingClientRect();
    const dist = Math.abs(x - (r.left + r.width / 2));
    if (dist < minDist) { minDist = dist; closest = btn; }
  });
  return closest;
}

export function highlightTab(tabs, btn) {
  tabs.forEach(b => b.classList.toggle("active", b === btn));
}
