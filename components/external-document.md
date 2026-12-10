# 外部文档流

面向从外部文档平台导入参考资料或发布产物的多步交互组件族：自适应容器 `ExternalDocumentDialog`、空间与目录选择器 `ExternalLocationPicker`、键值摘要 `ExternalDocumentDetails`、行内进度 `ExternalDocumentProgress` 与安全图标位 `ExternalDocumentLogo`。

<ReactStage demo="external-documents" label="ExternalDocumentDialog、ExternalLocationPicker、Details、Progress 与 Logo" />

## 构成

- `ExternalDocumentDialog`：桌面端渲染标准 [弹窗](./dialog.md)，`narrow={true}` 时自动切换为与 [模型配置](./model-config.md) 一致的底部抽屉（4/5 高度吸附、可上拉全屏与安全区底栏 `actions`）；多步流程切步时仅替换 `children`，外框保持稳定。
- `ExternalLocationPicker`：由空间 `<select>`、目录面包屑 `<nav aria-label="目录路径">` 与目录/文件列表组成（文件夹排前、文件排后并按名称排序）。传入 `onFile` 时为导入单选模式，文件可点击并带 `aria-pressed`；不传 `onFile` 时为发布目标目录模式，文件只读展示便于辨认重名。内置加载中（`ExternalDocumentProgress`）、空目录说明、出错重试（`ErrorNote`）与 `disabled` 态。
- `ExternalDocumentDetails`：`<dl>` 结构键值摘要列表，用于在确认前核对目标空间、目录路径与文件名。
- `ExternalDocumentProgress`：带工作状态符号的 `<output>` 行内进度提示。
- `ExternalDocumentLogo`：仅接受 `data:image/png;base64,` 宿主图标字节，未提供或非受信任前缀时安全回退到通用 `FileText` 图标（支持 `16 | 20 | 24` 三档尺寸）。

## 状态

| 状态 | 表现 |
|---|---|
| 导入模式（传 `onFile`） | 点击文件夹进入下一层，点击文件单选高亮（`aria-pressed="true"`） |
| 发布模式（不传 `onFile`） | 选中当前打开目录作为发布目标，文件行只读呈现用于确认同名冲突 |
| 加载中 / 空 / 出错 | `entries === undefined` 展示 `ExternalDocumentProgress`；空数组展示对应模式引导；`error` 展示 `ErrorNote` 与 `onRetry` |
| 桌面 / 窄屏 | `narrow={false}` 走 `Dialog`，`narrow={true}` 走底部抽屉，均支持 Esc 关闭与焦点归还 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab / Shift + Tab | 在空间下拉框、目录面包屑按钮、目录与文件列表项以及底部操作按钮间移动 |
| Enter / 空格 | 进入目录、选中导入文件、返回上级面包屑或提交确认按钮 |
| Esc | 关闭弹窗或底部抽屉，焦点归还触发按钮 |

## 何时用 / 何时不用

- 用：需要选择外部文档平台空间、浏览层级目录、核对摘要并等待导入或发布回执的多步流程。
- 不用：本地文件拖拽上传或发送框内直接粘贴链接导入（用 [发送框](./composer.md) 中的 `Composer` 与 `ExternalImportPanel`）；简单的单步文字确认（用 [弹窗](./dialog.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 外部平台图标仅传入经过校验的 PNG base64 数据，其余交由组件回退通用图标 | 直接把未经验证的外部图片 URL 拼进图标组件 |
| 在确认提交前使用 `ExternalDocumentDetails` 汇总空间、目录与文件名 | 仅靠弹窗标题概括目标路径，让用户无法二次核对 |
| 传入 `narrow` 让移动端无缝切为底部抽屉 | 在窄屏强行展示桌面宽弹窗造成目录树裁切 |

## 代码

```tsx
import {
  ExternalDocumentDetails,
  ExternalDocumentDialog,
  ExternalDocumentLogo,
  ExternalDocumentProgress,
  ExternalLocationPicker,
} from "band-design";

<ExternalDocumentDialog
  title="从云文档导入参考"
  narrow={isNarrow}
  onClose={close}
  actions={
    <button type="button" className="btn primary" disabled={!filePath} onClick={confirmImport}>
      确认导入
    </button>
  }
>
  <ExternalLocationPicker
    spaces={spaces}
    spaceId={spaceId}
    directory={directory}
    entries={entries}
    filePath={filePath}
    onSpace={setSpaceId}
    onDirectory={setDirectory}
    onFile={setFilePath}
  />
  <ExternalDocumentDetails
    rows={[
      { label: "目标空间", value: spaceName },
      { label: "选中文件", value: filePath ?? "尚未选择" },
    ]}
  />
</ExternalDocumentDialog>
```
