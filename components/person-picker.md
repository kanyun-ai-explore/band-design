# 人员选择器

按组织关系选人：上面是已选名单（头像、名字、账号、部门，可移出），下面是加人框，能搜人、按部门逐级进入、勾整个部门、粘贴一串账号。组件是 `band-design` 的 `PersonPicker`；只要加人框、名单自己管，用 `PersonSearch`。数据不在组件里：它只认一个 `PersonDirectory`，后面接组织架构还是别的用户目录，组件不知道。

## 何时用 / 何时不用

- 用：名单要从一个组织里选人，人多、要按部门找，或要一次加一整个部门。
- 不用：候选只有几个、不分部门（用 [可搜索选择](./combobox.md)）；值是自由文字、不必是真人（用 [标签输入](./tag-input.md)）；只展示一个人（用 [头像](./avatar.md)）。

## 看一看

<ReactStage demo="person-pickers" label="人员选择器：可编辑名单、只读名单" />
<ReactStage demo="person-pickers" label="人员选择器（390）" narrow />

- 弹层贴在输入框正下方，窄屏也一样，不改成抽屉。
- 点输入框先看到根部门；搜索时先列人，部门最多显示三条，其余收成「还有 N 个部门」。
- 部门行左边是三态勾选框：点框选或取消整个部门（含下级），点行进入。进了部门，第一行「整个某某部门」也是三态框。
- 名单里的人下面写部门路径；还没登录过的人标一句，不影响能不能选。

## 零件

| 零件 | 说明 |
|---|---|
| 已选名单 | 一行一人：头像、名字、账号、部门路径、移出按钮；空时写 `emptyText` |
| 加人框 | 输入框加贴在它下面的弹层：搜索结果、部门路径、逐级进入 |
| 部门行 | 三态勾选框加部门名与人数；只有带 `count` 与 `chain` 的部门才画勾选框 |
| 数据口 | `PersonDirectory`：`search` 必有；`browse`、`members`、`resolve` 都可缺，缺了就少一种用法（没有 `browse` 只能搜） |

## 状态与限制

- `max` 是名单上限：满了不再加；勾整个部门时先按人数判名额，超了整个不加并写原因。
- `locked` 里的人不能移出，原因写在行上；取消整个部门时也不动他们。
- `confirmRemove` 用在改动马上生效的名单：移出前在行内再确认一次。有「保存」的表单不用。
- `readOnly` 只列名单，没有加人框和移出按钮。
- 目录读不到时（`unavailable` 或回包带 `fallback`），原因一直写在弹层顶上，退回只能搜。
- 粘贴多个账号（空白、中英文逗号、顿号、分号隔开）按账号批量解析；找不到的列出来，`allowUnknown` 打开时按账号原样加。

## 名单与部门链（`usePersonList`）

读回来的名单只有 id 与显示名、没有部门链，而部门的半选、整部门取消要按链算。`usePersonList` 是配套的 hook：维护一份本页会话的部门链缓存，名单只经它的 `load` / `onChange` / `onLearn` 写，写入前一律从缓存补链；缓存里没有的 id 才向 `directory.resolve` 查一次，查到与没查到的都记下，本会话不再查。用法：`const people = usePersonList(directory)`；读回或保存回包的名单交 `people.load`；`PersonPicker` 传 `value={people.list}`、`onChange={people.onChange}`、`onLearn={people.onLearn}`；`people.noChain` 是名单里还没链的人数（没有部门树或组织架构没接上时是 0）。名单不需要部门勾选时不用它。

## 键盘与无障碍

- 输入框是组合框：↑ ↓ 在候选间移动并循环，焦点一直留在输入框；回车选人或进入部门，← 回上一级，空格在部门行上勾整个部门（含下级）；Esc 收起弹层，已选不变。
- 输入法组字时的回车与方向键归输入法，不触发选择。
- 名单是带标题的列表，标题写「<label>：已选 N 人」；移出按钮的名字带人名。

## 行为

下表每一行对应 `person-picker.test.tsx` 里的一条用例；用例渲染 `band-design` 里的真 `PersonPicker`（目录是内存里的虚构数据），在 jsdom 里打字、点击、按键。部门逐级进入、整部门勾选、粘贴账号、名额与异步取消这些更细的行为，由 Band 仓里 `PersonPicker` 自己的用例守着，不在这里重复。

| 场景 | 行为 | 测试 |
|---|---|---|
| 读屏 | 名单是带标题的列表，标题「<label>：已选 N 人」；加人框是组合框 | 「读屏：名单是带标题的列表，标题写「<label>：已选 N 人」；输入框是组合框」 |
| 移出 | 按钮的名字带人名；点了把这个人从名单拿掉 | 「移出：按钮的名字带人名，点了把这个人从名单里拿掉」 |
| 空名单 | 写 `emptyText`（缺省「还没有人」），不画列表 | 「空名单：写 emptyText 缺省的「还没有人」」 |
| 搜索选人 | 输入后 Enter 选中第一个命中的人，加进名单，焦点一直留在输入框 | 「搜索选人：输入后 Enter 选中第一个人，加进名单，焦点一直留在输入框」 |
| ↓ | 移动高亮，焦点仍在输入框 | 「↓ 移动高亮，焦点仍在输入框」 |
| Esc | 收起弹层，已选不变 | 「Esc 收起弹层，已选不变」 |
| `locked` | 被锁的人没有移出按钮，原因写在行上 | 「locked：被锁的人没有移出按钮，原因写在行上」 |
| `readOnly` | 只列名单，没有加人框和移出按钮 | 「readOnly：只列名单，没有加人框和移出按钮」 |

## 代码

`PersonPicker` 在 `band-design` 里，宿主提供，插件不用安装。`directory` 在页面里是一个本地对象；在 Band 里用 `peopleDirectory(ctx.people)` 接成数据口。

```tsx
import { PersonPicker, type PersonDirectory, type PickerPerson } from "band-design";

declare const directory: PersonDirectory;
const [members, setMembers] = useState<readonly PickerPerson[]>([]);

<PersonPicker
  label="添加成员"
  directory={directory}
  value={members}
  onChange={setMembers}
  max={200}
/>;
```
