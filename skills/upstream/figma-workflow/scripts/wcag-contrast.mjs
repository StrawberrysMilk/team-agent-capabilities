#!/usr/bin/env node

import process from 'node:process'

const usage = [
  'Usage: node wcag-contrast.mjs <foreground-hex> <background-hex>',
  '       node wcag-contrast.mjs --swatch <background-hex>',
].join('\n')

function linearize(channel) {
  if (channel <= 0.04045)
    return channel / 12.92
  return ((channel + 0.055) / 1.055) ** 2.4
}

function parseColor(input) {
  if (input.length !== 7 || !/^#[0-9a-f]{6}$/i.test(input)) {
    throw new Error(`Expected an opaque #RRGGBB color, received ${JSON.stringify(input)}`)
  }

  const hex = input.toUpperCase()
  const rgb8 = [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16))
  const srgb = rgb8.map(channel => channel / 255)
  const linear = srgb.map(linearize)
  const [red, green, blue] = linear
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue

  return { hex, rgb8, srgb, linear, luminance }
}

function gradeNormalText(ratio) {
  if (ratio >= 7)
    return 'AAA'
  if (ratio >= 4.5)
    return 'AA'
  return null
}

function contrast(foreground, background) {
  const brighter = Math.max(foreground.luminance, background.luminance)
  const darker = Math.min(foreground.luminance, background.luminance)
  const ratio = (brighter + 0.05) / (darker + 0.05)

  return {
    ratio,
    displayRatio: `${ratio.toFixed(2)}:1`,
    normalTextLevel: gradeNormalText(ratio),
  }
}

function calculate([foregroundInput, backgroundInput]) {
  const background = parseColor(backgroundInput)

  if (foregroundInput === '--swatch') {
    const black = parseColor('#000000')
    const white = parseColor('#FFFFFF')
    const blackText = {
      foreground: black,
      ...contrast(black, background),
    }
    const whiteText = {
      foreground: white,
      ...contrast(white, background),
    }
    const recommended = blackText.ratio >= whiteText.ratio
      ? blackText
      : whiteText
    return {
      background,
      blackText,
      whiteText,
      recommendedForeground: recommended.foreground.hex,
    }
  }

  const foreground = parseColor(foregroundInput)
  return {
    foreground,
    background,
    ...contrast(foreground, background),
  }
}

const args = process.argv.slice(2)
if (args.length === 1 && args[0] === '--help') {
  console.log(usage)
}
else {
  try {
    if (args.length !== 2)
      throw new Error('Expected exactly two arguments')
    console.log(JSON.stringify(calculate(args), null, 2))
  }
  catch (error) {
    console.error(`${error.message}\n${usage}`)
    process.exitCode = 1
  }
}
