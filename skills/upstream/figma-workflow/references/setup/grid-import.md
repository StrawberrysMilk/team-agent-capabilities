# 导入 ICON Grid 24

当前文件缺少可复用的同名网格主组件时执行以下步骤。

- 将 Skill 自带的 [静态 SVG 资源](../../assets/icon-grid-24.svg) 导入当前页面。调用 Figma MCP 的 `upload_assets`，传入当前文件的 `fileKey`、当前页面的 `currentPageId` 和 `count: 1`，将 SVG 字节 POST 到返回的上传 URL。

```sh
curl -f -X POST -H 'Content-Type: image/svg+xml' \
  --data-binary '@<skill-directory>/assets/icon-grid-24.svg' '<upload-url>'
```

- 将导入的可编辑矢量网格创建为主组件，命名为 `ICON Grid 24`，保持 24 × 24 px 尺寸。
