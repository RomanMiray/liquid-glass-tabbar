import { tabbarIconPair, tabbarIconSingle } from "../icons/tabbar-icons.js";

const TABS = [
  { icon: "home",      label: "Screen1", active: true },
  { icon: "favorites", label: "Screen2" },
  { icon: "create",    main: true },
  { icon: "gallery",   label: "Screen3" },
  { icon: "profile",   label: "Screen4" },
];

function renderTab(tab) {
  if (tab.main) {
    return `
      <button class="tabbar-btn tabbar-main" data-label="${tab.icon}">
        <span class="tabbar-icon tabbar-icon-main">
          ${tabbarIconSingle(tab.icon)}
        </span>
      </button>`;
  }

  return `
    <button class="tabbar-btn${tab.active ? " active" : ""}" data-label="${tab.label}">
      <span class="tabbar-icon">
        ${tabbarIconPair(tab.icon)}
      </span>
      <span class="tabbar-label">${tab.label}</span>
    </button>`;
}

export function renderTabbar() {
  const nav = document.getElementById("tabbar");
  nav.innerHTML = TABS.map(renderTab).join("");
}
