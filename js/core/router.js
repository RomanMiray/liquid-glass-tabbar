import { tabbarIconBackground } from "../icons/tabbar-icons.js";

const SCREENS = {
  "Screen1": { title: "Screen1", icon: "home", theme: "screen1" },
  "Screen2": { title: "Screen2", icon: "favorites", theme: "screen2" },
  "Screen3": { title: "Screen3", icon: "gallery", theme: "screen3" },
  "Screen4": { title: "Screen4", icon: "profile", theme: "screen4" },
};

export function showScreen(label) {
  const screen = SCREENS[label];
  if (!screen) return;

  const content = document.getElementById("content");
  const backgroundIcon = document.querySelector(".screen-icon");

  document.body.dataset.screen = screen.theme;
  content.innerHTML = `
    <h1>${screen.title}</h1>
    <p>Selected tab: ${screen.title}</p>
  `;

  content.classList.remove("screen-enter");
  backgroundIcon.classList.remove("icon-enter");
  void content.offsetWidth;
  void backgroundIcon.offsetWidth;
  content.classList.add("screen-enter");

  backgroundIcon.innerHTML = tabbarIconBackground(screen.icon);
  backgroundIcon.classList.add("icon-enter");
}
