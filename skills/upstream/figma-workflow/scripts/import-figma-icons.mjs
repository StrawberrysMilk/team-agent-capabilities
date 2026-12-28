#!/usr/bin/env node
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { parseArgs } from 'node:util'

const paints = [
  'fill',
  'stroke',
  'color',
  'stop-color',
  'flood-color',
  'lighting-color',
]
const stylePaint = new RegExp(`((?:^|;)\\s*(?:${paints.join('|')})\\s*:)([^;]+)`, 'gi')
const inheritedPaints = /^(?:none|transparent|currentcolor|inherit|initial|unset|revert(?:-layer)?|context-(?:fill|stroke))$/i

function validateFilename(filename) {
  if (typeof filename !== 'string' || !/^[^/\\:*?"<>|]+\.svg$/i.test(filename)
    || [...filename].some(character => character.charCodeAt(0) < 0x20)) {
    throw new Error('请提供合法的 SVG 文件名')
  }
}

function blackPaint(value) {
  const paint = value.trim()
  if (inheritedPaints.test(paint))
    return value

  const important = paint.match(/^(.*?\S)(\s*!important)$/i)
  if (important)
    return blackPaint(important[1]) + important[2]

  const reference = paint.match(/^(url\(#[^)]+\))(?:\s+(\S.*))?$/i)
  if (reference) {
    return reference[1] + (reference[2]
      ? ` ${blackPaint(reference[2])}`
      : '')
  }

  const hex = paint.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i)?.[1]
  if (hex?.length === 4)
    return `#000${hex.slice(-1)}`
  if (hex?.length === 8)
    return `#000000${hex.slice(-2)}`
  if (hex || /^[a-z]+$/i.test(paint))
    return '#000000'

  const colorFunction = paint.match(/^(?:rgb|hsl)a?\(([^()]*)\)$/i)
  if (colorFunction) {
    const [channels, slashAlpha] = colorFunction[1].split('/')
    const alpha = (slashAlpha ?? channels.split(',')[3])?.trim()
    return alpha
      ? `rgba(0, 0, 0, ${alpha})`
      : '#000000'
  }

  throw new Error(`无法保留透明度并转换颜色 ${JSON.stringify(value)}`)
}

function prepareSvg(svg, template) {
  // Match whole tags, including quoted attributes, without reserializing SVG paths.
  const markup = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<(\/?)([A-Za-z_][\w:.-]*)([\s/](?:[^<>"']|"[^"]*"|'[^']*')*)?>/g
  const elements = []
  let svgRoot = false
  let cursor = 0
  const result = svg.replace(markup, (tag, closing, name, attributes = '', offset) => {
    const text = svg.slice(cursor, offset)
    if (text.includes('<') || (!elements.length && text.trim()))
      throw new Error('导出内容包含无效的 SVG 标记')
    cursor = offset + tag.length
    if (!name)
      return tag
    if (closing) {
      if (elements.pop() !== name)
        throw new Error(`SVG 标签未正确闭合 ${name}`)
      return tag
    }
    if (!elements.length) {
      if (svgRoot || name !== 'svg' || !/\sxmlns\s*=\s*(["'])http:\/\/www\.w3\.org\/2000\/svg\1/.test(attributes))
        throw new Error('导出内容不是 SVG')
      svgRoot = true
    }

    const isMask = name === 'mask' || elements.includes('mask')
    if (!attributes.endsWith('/'))
      elements.push(name)
    if (!template || isMask)
      return tag // Mask paint can control visibility.
    if (['style', 'image', 'foreignObject'].includes(name))
      throw new Error(`SVG 含 <${name}>，请在 Figma 应用图层颜色或转为路径后重新导出`)

    return tag.replace(/(\s+)([\w:.-]+)(\s*=\s*)(["'])([\s\S]*?)\4/g, (attribute, space, key, equals, quote, value) => {
      if (key === 'style') {
        value = value.replace(stylePaint, (_, prefix, paint) => {
          const color = paint.trimStart()
          const whitespace = paint.slice(0, paint.length - color.length)
          return prefix + whitespace + blackPaint(color)
        })
      }
      else if (paints.includes(key)) {
        value = blackPaint(value)
      }
      else {
        return attribute
      }
      return space + key + equals + quote + value + quote
    })
  })

  if (!svgRoot || elements.length || svg.slice(cursor).trim())
    throw new Error('导出内容不是完整的 SVG')
  return template
    ? `${result.trimEnd()}\n`
    : svg
}

function readIcons(exportFile, template) {
  const data = JSON.parse(readFileSync(exportFile, 'utf8'))
  if (typeof data?.fileKey !== 'string' || !data.fileKey || !Array.isArray(data.icons) || !Array.isArray(data.skipped))
    throw new Error('请使用 Figma 图标导出脚本生成的 JSON')

  for (const { id, filename, reason } of data.skipped)
    console.error(`跳过 ${filename}（${id}，${reason}）`)

  const icons = new Map()
  for (const { id, name, pageId, filename, svg } of data.icons) {
    try {
      if (typeof id !== 'string' || !id || typeof pageId !== 'string' || !pageId || typeof svg !== 'string')
        throw new Error('缺少图标来源或 SVG 内容')
      validateFilename(filename)
      const key = filename.toLowerCase()
      if (icons.has(key))
        throw new Error(`文件名与 ${icons.get(key).name} 冲突`)
      icons.set(key, {
        name,
        filename,
        svg: prepareSvg(svg, template),
      })
    }
    catch (error) {
      throw new Error(`${name}（${id}） ${error.message}`)
    }
  }
  if (!icons.size)
    throw new Error('没有可导入的图标')
  return icons
}

function importIcons(icons, output, options) {
  const existing = new Map(existsSync(output)
    ? readdirSync(output).map(name => [
        name.toLowerCase(),
        name,
      ])
    : [])
  const changed = []
  for (const [key, icon] of icons) {
    const { name, filename, svg } = icon
    const existingName = existing.get(key)
    const target = join(output, filename)
    if (existingName) {
      if (existingName !== filename || !lstatSync(target).isFile())
        throw new Error(`${filename} 与已有资源 ${existingName} 冲突`)
      if (readFileSync(target, 'utf8') === svg) {
        console.log(`${name} → ${target}（内容相同）`)
        continue
      }
      if (!options.replace)
        throw new Error(`${target} 已存在。更新同名 SVG 请传入 --replace`)
    }
    changed.push(icon)
  }
  for (const { name, filename } of changed)
    console.log(`${name} → ${join(output, filename)}`)
  if (options['dry-run'] || !changed.length)
    return

  mkdirSync(output, { recursive: true })
  const stage = mkdtempSync(join(output, '.import-'))
  try {
    for (const { filename, svg } of changed)
      writeFileSync(join(stage, filename), svg)
    for (const { filename } of changed)
      renameSync(join(stage, filename), join(output, filename))
  }
  finally {
    rmSync(stage, { recursive: true, force: true })
  }
}

try {
  const { values, positionals } = parseArgs({
    options: {
      'output': { type: 'string' },
      'template': { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      'replace': { type: 'boolean' },
    },
    allowPositionals: true,
  })
  if (!values.output || positionals.length !== 1)
    throw new Error('用法 node import-figma-icons.mjs --output <资源目录> [--template] [--dry-run] [--replace] <导出.json>')
  importIcons(readIcons(positionals[0], values.template), resolve(values.output), values)
}
catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
