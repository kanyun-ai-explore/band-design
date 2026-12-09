/**
 * jsdom 缺的几样浏览器能力（getAnimations、顶层弹层的显示样式、checkVisibility、命中测试），`@ui-sdk/react` 的弹层要用。
 * 它们由 `@ui-sdk/core/testing` 的 `mount()` 在内部补上（`fillGaps`，不对外导出），这里借它挂一次最小的原语，
 * 让不经 `./overlays/test-driver` 的用例（Combobox 的老用例）也有同一套补丁。只在有 DOM 的文件里跑。
 */
import { button } from "@ui-sdk/core/button";
import { mount } from "@ui-sdk/core/testing";

if (typeof document !== "undefined") {
  mount(button, {}, "<root>gaps</root>").unmount();
}
