# Figma 图标导出与导入

## 确定导出对象

按 [图标使用](../usage.md) 定位主组件或独立图标图层，并确认其所属的 Figma 文件及实际节点 ID。根据项目的资源规范和使用状态选择导出对象。

- 多个状态仅颜色不同且代码使用模板渲染时，选择约定的基础图形，由代码设置各状态的颜色。
- 状态之间存在轮廓、填充区域或其他图形差异时，按实际需要分别导出。
- 按目标项目已存在的命名规则为每个导出对象指定 SVG 文件名。无法确定对应图标来源时，记录缺项。

## 导出 SVG

读取 [Figma 导出脚本](../../../scripts/export-figma-icons.js)，在末尾追加调用。参数使用已确认的文件 key、源图标节点 ID 和目标 SVG 文件名。以下为调用格式，其中各值均取自当前任务。

<!-- eslint-skip -->

```js
return await exportIcons({
  fileKey,
  icons: [
    { id: iconNodeId, filename: resourceFilename },
  ],
})
```

使用 Figma MCP 的 Plugin API 执行能力在对应文件中执行。允许一次导出来自同一文件不同页面的图标。返回的 JSON 包含文件 key、每个图标的节点 ID、原名称、所属页面 ID、目标文件名和 SVG 内容，以及无法导出的节点。将 JSON 对象保存到临时文件。

## 导入项目

根据目标项目的资源加载和打包方式确认输出目录。从 [Node.js 导入脚本](../../../scripts/import-figma-icons.mjs) 的实际路径运行命令，替换示例中的脚本路径、输出目录和导出文件路径。

```text
用法：
  node "<script-path>" --output "<resource-directory>" [选项] "<export-json>"

选项：
  --output <resource-directory>  目标资源目录（必填）
  --template                     将单色图标转成黑色模板，保留 none、透明度、
                                 遮罩、描边宽度及路径（默认保留原 SVG）
  --dry-run                      预览文件名及目标路径
  --replace                      允许更新同名资源
```

完成后核对实际写入的资源与导出节点的对应关系，并确认项目能够通过现有资源入口加载图标。
