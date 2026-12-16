import { showScreen } from "../core/router.js";
import { createIndicator } from "./indicator.js";
import { initDrag } from "./drag.js";
import { highlightTab } from "./helpers.js";
import { initLens } from "./lens.js";

export function initTabbar() {
  const tabbar = document.getElementById("tabbar");
  if (!tabbar) return;

  const tabs = [...tabbar.querySelectorAll(".tabbar-btn:not(.tabbar-main)")];
  if (!tabs.length) return;

  const indicator = createIndicator(tabbar, tabs);
  initLens(tabbar, indicator.el);

  function commitSelection(btn) {
    if (!btn) return;
    highlightTab(tabs, btn);
    indicator.moveToButton(btn);
  }

  function selectScreen(btn) {
    if (!btn) return;
    showScreen(btn.dataset.label);
  }

  initDrag({ tabbar, tabs, indicator, onSelect: selectScreen, onCommit: commitSelection });

  tabs.forEach(btn => {
    btn.addEventListener("click", event => {
      if (event.detail !== 0) return;
      commitSelection(btn);
      selectScreen(btn);
    });
  });

  const activeTab = () => tabs.find(btn => btn.classList.contains("active")) || tabs[0];
  highlightTab(tabs, activeTab());
  indicator.moveToButton(activeTab(), true);

  window.addEventListener("resize", () => {
    indicator.measure();
    indicator.moveToButton(activeTab(), true);
  }, { passive: true });
}