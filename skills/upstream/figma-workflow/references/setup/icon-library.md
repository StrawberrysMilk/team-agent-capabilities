# 初始化 Figma 图标库

对需要初始化的每个不同 Figma 文件执行一次。

1. 读取文件的现有页面，查找名为 `icons` 的页面。存在时复用，缺少时通过 Figma Plugin API 创建页面并设置名称 `icons`。
2. 查找名为 `ICON Grid 24` 的主组件，核对其尺寸为 24 × 24 px。已有组件时复用，按 [页面管理规范](../page.md) 维护其在图标页的归属和实例引用。
3. 缺少该组件时，切换到 `icons` 页面，按 [导入 ICON Grid 24](grid-import.md) 上传 Skill 自带的静态 SVG，并创建名为 `ICON Grid 24` 的主组件。

完成后确认对应文件有 `icons` 页面及 24 × 24 px 的 `ICON Grid 24` 主组件，重复初始化时复用已有页面与组件。
