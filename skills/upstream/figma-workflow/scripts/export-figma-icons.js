/* global figma:readonly */
// Run in the Figma Plugin API with the source file key and confirmed icon node IDs.
// eslint-disable-next-line no-unused-vars, unused-imports/no-unused-vars -- The documented Figma MCP snippet appends the call.
async function exportIcons({ fileKey, icons }) {
  if (!fileKey || figma.fileKey !== fileKey)
    throw new Error('请在指定的 Figma 文件执行导出')
  if (!Array.isArray(icons) || !icons.length)
    throw new Error('请提供需要导出的图标节点及目标文件名')

  const exported = []
  const skipped = []

  for (const { id, filename } of icons) {
    if (typeof id !== 'string' || !id || typeof filename !== 'string' || !filename)
      throw new Error('每个图标都需要指定节点 ID 和目标文件名')

    const node = await figma.getNodeByIdAsync(id)
    if (!node || typeof node.exportAsync !== 'function') {
      skipped.push({ id, filename, reason: '找不到可导出的图标节点' })
      continue
    }

    let page = node.parent
    while (page && page.type !== 'PAGE')
      page = page.parent
    if (!page) {
      skipped.push({ id, filename, reason: '无法确定图标所属页面' })
      continue
    }

    const svg = await node.exportAsync({ format: 'SVG_STRING' })
    exported.push({
      id: node.id,
      name: node.name,
      pageId: page.id,
      filename,
      svg,
    })
  }

  return { fileKey, icons: exported, skipped }
}
