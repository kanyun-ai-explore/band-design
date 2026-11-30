# 设置页

个人设置、项目设置、工坊设置、部署管理用同一个骨架：左边分区导航，右边页头加内容。作用域由入口决定，页面里不切换。设置分区只用这一页的组件拼，不另画外框、列表行和读取状态；表单部分见 [组件 · 表单](../components/form.md)。

下面每一块都是 `band-design` 里的真组件。手机宽度那一列按 390 画，规则就是产品里 600 以下那一份。

## 什么时候用

- 用：一个对象（你自己、一个项目、一个工坊、整个部署）的配置页——列出有哪些、改一条、加一条、删一条。插件往项目设置里加分区（`band-settings/tabs` 插槽）时，分区内容也用这一套。
- 不用：项目页里的面板、查看器、浮层（各有自己的版式，见 [面板](./panels.md)、[查看器](./viewers.md)）；一次性的对话框式确认（用 `SettingsDialog` 就够，不要整套外框）；营销页、文档页。

## 骨架

<ReactStage demo="settings-list" label="个人设置：模型配置列表（宽屏）" />
<ReactStage demo="settings-list" label="个人设置：模型配置列表（390）" narrow />

| 部位 | 规则 |
|---|---|
| 分区导航 | 宽 216。导航头写作用域名（「设置」「项目设置」），个人作用域第二行写「只有你看得到这里」；项目、工坊设置的对象头沿用页面顶栏，导航头不画面包屑。组名是小字；选中项浅底墨字，不用蓝。导航是链接列表（`aria-current="page"`），点了换地址，不是标签页 |
| 内容区 | 最宽 824（含左右留白），滚动只发生在内容区 |
| 页头 | 标题（分区名）、一句说明这里管什么、谁看得到，主操作靠右，一页最多一个 |
| 多节 | 一个分区里要分节时用 `h2`，节与节之间留白，不画线、不套卡 |
| 手机宽度 | 600 以下导航自成一页；分区页头上方出现「‹ 设置」，主操作折到说明下面，行上的快捷操作折到元信息下面 |

## 三种形态

内容只有列表、详情、新增三种，每个分区是这三种的组合。

| 形态 | 规则 |
|---|---|
| 列表 | 行不画框不画线，悬停垫浅底。一行 = 名称 + 标记 / 一行元信息 / 右端最多一个快捷操作 + 进详情的箭头；成员这类行首可以放头像。整行可点进详情。替换、删除不在行上 |
| 详情 | 顶部「‹ 列表名」返回。概况用定义列表，不画框；下面按节放可改的内容；最后是危险操作区 |
| 新增 | 占满内容区，顶部「‹ 列表名」返回。保存后回列表，新行浅绿底停四拍 |

<ReactStage demo="settings-detail" label="项目设置：一位成员的详情" />
<ReactStage demo="settings-new" label="个人设置：添加模型配置（390）" narrow />

危险操作区只在详情页最下面，每项一行（动作、后果一句、按钮），按钮是 `.btn.danger`，不画红框。

## 读取状态

每个分区都画这六种。页头在任何状态下都照常画，变的只有内容区；加载时主操作置灰。

<ReactStage demo="settings-states" label="通知渠道的六种读取状态" />

| 状态 | 画法 |
|---|---|
| 加载 | 五线谱（`.tuning`）配「正在读取通知渠道…」这样写清读的是什么，不画灰条骨架 |
| 空 | 休止符插画 + 一句「还没有什么、有了能做什么」+ 主操作；没有权限新增的人不画按钮 |
| 有数据 | 列表或详情 |
| 读失败 | 一行「通知渠道没读出来：网络断了」这样的话 +「重试」 |
| 没有权限 | 标题「没有权限看…」、谁能看、去找谁、一个离开的按钮；不画重试 |
| 环境没开通 | 同上的版式，写这个环境缺什么 |

## 组件

| 组件 | 画什么 |
|---|---|
| `SettingsLayout` | 分区导航 + 内容区；手机宽度两页。跳转与未保存离开的确认读 `ctx`，由宿主接在它外面，不在 `band-design` 里 |
| `SettingsHead` | 页头 |
| `SettingsBack` | 「‹ 列表名」 |
| `SettingsRows` / `SettingsRow` | 列表与一行；`leading` 放头像，`isNew` 标刚存的那一行 |
| `SettingsFacts` | 详情概况的定义列表 |
| `SettingsSection` | 一节：`h2` + 可选说明 + 内容 |
| `SettingsLoading` / `SettingsEmpty` / `SettingsReadError` / `SettingsNoAccess` | 读取状态 |
| `SettingsDanger` / `SettingsDangerRow` / `SettingsDialog` | 危险操作区与确认弹窗 |
| `SettingsSingle` / `SettingsChoices` | 只有一份设置的分区（提醒、批准；不分节、不画 `h2`）与一排勾选 |
| `SettingsPicks` | 选项块（单选）：先选类型、下面再填该填的字段的表单最前面（新建工坊的「从哪开始」）；每块一句标题加一句说明，选中的块 `--accent-soft` 底加 2px `--accent` 内描边，窄屏一列 |
| `SettingsField` | 表单字段行；`required` 标「必填」，`optional` 标「选填」，出错时提示换红字并当场播报（`role="alert"`） |

```tsx
import { SettingsHead, SettingsLayout, SettingsLoading, SettingsRow, SettingsRows } from "band-design";

<SettingsLayout navLabel="项目设置分区" title="项目设置" groups={groups} current="notify" onNavigate={navigate}>
  <SettingsHead title="通知渠道" desc="有人要批准、回合结束时发到哪里。" action={add} />
  {rows ? (
    <SettingsRows label="通知渠道">
      {rows.map((r) => <SettingsRow key={r.id} title={r.name} meta={[r.kind]} onOpen={() => open(r)} />)}
    </SettingsRows>
  ) : (
    <SettingsLoading text="正在读取通知渠道…" />
  )}
</SettingsLayout>
```
