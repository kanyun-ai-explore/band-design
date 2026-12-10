# 连接状态条

单行轻带呈现当前运行环境（本地守护进程、SSH 远端或云端沙盒）的连接状态与延迟，并在断线或凭据失效时就地给出重连入口。

## 何时用 / 何时不用

- 用：工作区顶部或侧栏上方交代当前执行宿主是否在线、正在重连、离线或需要重新鉴权。
- 不用：要汇总多条可展开的待办提醒（用 [通知条](./notice-stack.md)）；要反馈单次表单或面板读取失败（用 [错误提示](./error-note.md)）。

## 看一看

<ReactStage demo="connection-banners" label="连接状态条：已连接、重连中、鉴权过期与离线四态" />
<ReactStage demo="connection-banners" label="连接状态条（390）" narrow />

- 四态均无外框，行尾复用 Band Design 原生 `<Glyph>`（已连接用浅勾、重连中用电平条、待重新验证用延长记号、离线用红标），动作按钮复用 `.btn sm`。
- `auth-expired` 琥珀底仅属于宿主应用级「待处理」阻塞，工坊带进来的插件不可拿它作一般提醒；仅 `offline` 与 `auth-expired` 切为 `role="alert"`。

## 零件

| 零件 | 说明 |
|---|---|
| 宿主名与说明 | 当前运行环境名称、书面语状态说明及在线时的等宽延迟读数 |
| 动作与状态符号 | 可选 `.btn sm` 主操作按钮（如「重新连接」「重新验证」）、`extra` 次动作槽与行尾 `<Glyph>` |

## 行为

| 状态 | 行为 |
|---|---|
| 正常在线 | 展示延迟读数，不抢视线 |
| 断线 / 鉴权过期 | 切换语义底色与 `role="alert"`，露出重连或重新验证按钮 |
| 减少动态 | 电平条符号随全站减少动态规则自动停在完整一帧 |

## 响应式

容器查询（`container: band-conn / inline-size`）在 ≤ 400px 时把动作按钮折到状态说明下方右对齐。

## 代码

```tsx
import { ConnectionBanner } from "band-design";

<ConnectionBanner
  state="auth-expired"
  target="云端沙盒 · prod-west"
  action={{ label: "重新验证", onClick: () => {} }}
/>
```
