# 表单

设置里的表单只摆位置：标签、必填、提示、出错、计数、操作行。输入本身是 [输入框](./field.md) 的 `.field`，组件不另画控件。外框与读取状态见 [视图 · 设置](../views/settings.md)。

## 何时用 / 何时不用

- 用：设置分区里的新增页、详情页里可改的那一节、单页设置（提醒、批准）的表单。
- 不用：发送框、评论框、查找框这类组合输入（用 [输入框](./field.md) 的 `.field-host`）；工坊的参数表单（`band-params-form` 有自己的版式）；只有一个开关的地方（直接用开关，即改即存，不需要表单和保存按钮）。

## 字段行

<ReactStage demo="form-fields" label="字段行：必填、提示、出错、计数、只读" />
<ReactStage demo="form-fields" label="字段行（390）" narrow />

- 标签在上；必填在标签旁写「必填」。
- 提示、出错、计数在输入下面一行，用输入框的 `.field-note`（出错加 `.err`）与 `.field-count`；出错时输入挂 `aria-invalid`，读屏经 `aria-describedby` 念出来。格式错在离开字段时就提示；服务端的校验错误贴到对应字段下。
- 计数靠右；超了（`over`）计数变红，同时按钮置灰并写缺什么。
- 只读的值能选中、能复制，字是正文色，和禁用区分开。
- 按钮置灰时旁边写缺什么（「还差 key 没填」），不只写「还有必填项没填」。

## 保存反馈

只有三档，按控件和动作选；一个分区里同一种控件不混用两档。不用 Toast：反馈贴在触发它的地方，读屏走 `aria-live`。

| 档 | 用在 | 过程 | 成功 | 失败 |
|---|---|---|---|---|
| 即改即存 | 开关、单选 | 控件锁住 | 控件旁「已保存」停四拍 | 回到原值，下面红字写原因 |
| 点保存 | 文字字段、多选 | 按钮写「正在保存…」，字段禁用 | 按钮旁「已保存」停四拍 | 输入保留，错误贴字段下或按钮旁 |
| 校验后保存 | 凭据 | 按钮写「正在验证…」，旁边写在做什么 | 回列表，新行标出来 | 「没保存：」开头，写原因和下一步，输入留在框里 |

三档都能点，第一下演示失败，第二下成功：

<ReactStage demo="form-save" label="三档保存反馈" />

## 离开与危险操作

填了还没保存就离开（点导航、点「‹ 列表名」、点「取消」），先问「继续填写」还是「放弃并离开」。危险操作的确认弹窗标题问动作，正文列后果，末尾写能不能恢复，按钮写后果；不用输入名字确认。

<ReactStage demo="form-dialogs" label="离开确认与危险操作确认" />

## 选项块、即时开关与骨架件

单页配置与多步骤起点可使用 `SettingsSingle`、`SettingsPicks`、`SettingsSwitch`、`SettingsChoices` 与 `SettingsNotice` 组合；加载骨架提供延迟感知的 `SettingsLoading`、无延迟三行骨架 `SettingsLoadingRows` 以及切页过渡层专用的 `SettingsLoadingStatic`。

<ReactStage demo="settings-extras" label="选项块、即时开关、多选行与加载骨架" />

## 组件

设置骨架、列表、详情与读取状态完整示例另见 [视图 · 设置](../views/settings.md)，下表列出 `band-design` 提供的完整 `Settings*` 组件族：

| 分类 | 组件 | 用途 |
|---|---|---|
| 骨架与页头 | `SettingsLayout`、`SettingsHead`、`SettingsBack` | 分区导航与内容区骨架（支持整页与弹窗搜索模式）、分区页头与返回链接 |
| 列表与详情 | `SettingsRows`、`SettingsRow`、`SettingsFacts`、`SettingsSection` | 列表容器、整行入口（支持头像位与新增高亮 `isNew`）、定义列表概况与分节 |
| 表单与控件 | `SettingsForm`、`SettingsField`、`SettingsActions`、`SettingsSingle`、`SettingsChoices`、`SettingsPicks`、`SettingsSwitch` | 表单容器、字段行（自动绑定 `id`/`aria-describedby`/`aria-invalid`）、操作行、单页分区、自动折行多选、单选选项块与即时生效开关 |
| 反馈与播报 | `SettingsSaveState`、`SettingsSaved`、`SettingsNotice` | 保存过程与失败提示、「已保存」状态字与读屏专用礼貌播报 |
| 读取与权限状态 | `SettingsLoading`、`SettingsLoadingRows`、`SettingsLoadingStatic`、`SettingsEmpty`、`SettingsReadError`、`SettingsNoAccess` | 延迟加载骨架、纯骨架行、静态过渡骨架、空状态、读取失败重试与无权限提示 |
| 危险操作与确认 | `SettingsDanger`、`SettingsDangerRow`、`SettingsDialog` | 详情页底部危险操作区与后果确认弹窗（窄屏自动切换底部抽屉） |

未保存离开的确认由宿主接入；「已保存」停留时长由调用方控制，`SettingsSaveState` 与 `SettingsSaved` 仅负责呈现与读屏播报。

```tsx
import {
  SettingsActions,
  SettingsField,
  SettingsForm,
  SettingsPicks,
  SettingsSaveState,
  SettingsSwitch,
} from "band-design";

<SettingsForm label="添加渠道" onSubmit={save}>
  <SettingsPicks
    label="渠道类型"
    value={kind}
    onChange={setKind}
    options={[
      { value: "webhook", label: "群机器人", line: "通过 webhook 推送审批与交付动态。" },
      { value: "mail", label: "邮件", line: "仅在需要审批时发送邮件提醒。" },
    ]}
  />
  <SettingsField label="渠道地址" required hint="群机器人的 webhook 地址。" error={err}>
    {(p) => <input {...p} className="field" value={url} onChange={(e) => setUrl(e.target.value)} />}
  </SettingsField>
  <SettingsSwitch
    label="回合结束后发送通知"
    note="开启后立即生效。"
    checked={enabled}
    saved={switchSaved}
    onChange={toggle}
  />
  <SettingsActions>
    <button type="submit" className="btn primary" disabled={!url || saving}>
      {saving ? "正在保存…" : "添加渠道"}
    </button>
    <SettingsSaveState saved={saved} failed={failed} missing={url ? undefined : "还差渠道地址没填"} />
  </SettingsActions>
</SettingsForm>
```
