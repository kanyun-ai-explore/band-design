import { appWalk } from "./app-walk";
import { chat } from "./chat";
import { review } from "./review";
import { staged } from "./staged";
import { storyboard } from "./storyboard";
import type { LayoutTemplate } from "./types";

export { FLOW_DEFAULT } from "./flow-default";
export type { LayoutTemplate } from "./types";

/** 五种模板，按总览的顺序。 */
export const LAYOUT_TEMPLATES: readonly LayoutTemplate[] = [
  review,
  chat,
  staged,
  storyboard,
  appWalk,
];

/** 路由里的 id，route-table 读它。 */
export const TEMPLATE_IDS = LAYOUT_TEMPLATES.map((t) => t.id);
