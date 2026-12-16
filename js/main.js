import { showScreen } from "./core/router.js";
import { renderTabbar } from "./tabbar/tabbar-render.js";
import { initTabbar } from "./tabbar/index.js";

showScreen("Screen1");
renderTabbar();
initTabbar();
