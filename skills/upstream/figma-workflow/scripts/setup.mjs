#!/usr/bin/env node

import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import process from 'node:process'
import { parseArgs } from 'node:util'

const roles = [
  { value: 'designer', label: '设计师', description: '在 Figma 中设计和维护界面' },
  { value: 'developer', label: '开发者', description: '根据设计稿实现或维护代码' },
  { value: 'both', label: '两者兼有', description: '同时负责设计与开发' },
]

function readConfig(configPath) {
  let content
  try {
    content = readFileSync(configPath, 'utf8')
  }
  catch (error) {
    if (error.code === 'ENOENT') {
      return { projects: {} }
    }
    throw error
  }

  const config = JSON.parse(content)
  if (!config?.projects || typeof config.projects !== 'object' || Array.isArray(config.projects)) {
    throw new Error(`Invalid projects mapping in ${configPath}`)
  }
  for (const [projectDir, fileKey] of Object.entries(config.projects)) {
    if (!isAbsolute(projectDir) || typeof fileKey !== 'string' || !/^[\w-]+$/.test(fileKey)) {
      throw new Error(`Invalid project mapping for ${projectDir}`)
    }
  }
  if (config.pendingSetup !== undefined) {
    const pending = config.pendingSetup
    if (!pending || typeof pending !== 'object' || Array.isArray(pending)) {
      throw new Error(`Invalid pending setup in ${configPath}`)
    }
    for (const [directory, role] of Object.entries(pending)) {
      if (!Object.hasOwn(config.projects, directory) || !roles.some(item => item.value === role)) {
        throw new Error(`Invalid pending setup for ${directory}`)
      }
    }
  }
  return config
}

function findMapping(projects, projectDir) {
  return Object.entries(projects)
    .filter(([directory]) => {
      const remainder = relative(directory, projectDir)
      return !isAbsolute(remainder) && remainder !== '..' && !remainder.startsWith(`..${sep}`)
    })
    .sort(([a], [b]) => resolve(b).length - resolve(a).length)[0]
}

function parseFileKey(fileUrl) {
  if (!fileUrl) {
    return null
  }
  const url = new URL(fileUrl)
  const [, type, key] = url.pathname.split('/')
  const fileTypes = [
    'design',
    'file',
    'board',
    'slides',
    'make',
  ]
  if (url.protocol !== 'https:' || !['figma.com', 'www.figma.com'].includes(url.hostname)
    || !fileTypes.includes(type) || !/^[\w-]+$/.test(key ?? '')) {
    throw new Error('Expected a complete Figma file URL')
  }
  return key
}

function inspect(config, projectDir, fileKey, role, initialize) {
  const mapping = findMapping(config.projects, projectDir)
  const resolvedFileKey = fileKey ?? mapping?.[1] ?? null
  const pendingRole = mapping && config.pendingSetup?.[mapping[0]]
  if (pendingRole && !initialize) {
    if (resolvedFileKey !== mapping[1] || (role && role !== pendingRole)) {
      throw new Error('Pending setup differs from this request. Confirm the project mapping before reinitializing with --initialize.')
    }
    return {
      status: 'needs-setup',
      nextAction: 'initialize',
      projectDir: mapping[0],
      fileKey: mapping[1],
      role: pendingRole,
      questions: [],
    }
  }
  if (mapping && !initialize) {
    return {
      status: 'ready',
      nextAction: 'continue',
      projectDir,
      matchedProjectDir: resolve(mapping[0]),
      fileKey: resolvedFileKey,
    }
  }

  const resolvedRole = role ?? pendingRole
  const questions = []
  if (!resolvedRole) {
    questions.push({
      id: 'role',
      header: '当前角色',
      question: '你在当前工程中担任什么角色？',
      options: roles,
    })
  }
  if (!resolvedFileKey) {
    questions.push({
      id: 'fileUrl',
      header: 'Figma 文件',
      question: `请提供工程 ${projectDir} 对应的完整 Figma 文件链接。`,
    })
  }
  return {
    status: 'needs-setup',
    nextAction: questions.length ? 'ask-user' : 'save',
    projectDir,
    fileKey: resolvedFileKey,
    role: resolvedRole ?? null,
    questions,
  }
}

function updateMapping(command, configPath, projectDir, fileKey, role) {
  if (!role) {
    throw new Error('Expected --role for setup')
  }
  mkdirSync(dirname(configPath), { recursive: true })
  const lockPath = `${configPath}.lock`
  writeFileSync(lockPath, '', { flag: 'wx', mode: 0o600 })
  const tempPath = `${configPath}.${randomUUID()}.tmp`
  try {
    const config = readConfig(configPath)
    const resolvedFileKey = fileKey ?? findMapping(config.projects, projectDir)?.[1]
    if (command === 'complete') {
      if (config.pendingSetup?.[projectDir] !== role || config.projects[projectDir] !== fileKey) {
        throw new Error('No matching pending setup. Run check again.')
      }
      delete config.pendingSetup[projectDir]
    }
    else {
      if (!resolvedFileKey) {
        throw new Error('Confirm the Figma file URL before saving the project mapping')
      }
      config.projects[projectDir] = resolvedFileKey
      config.pendingSetup ??= {}
      config.pendingSetup[projectDir] = role
    }
    writeFileSync(tempPath, `${JSON.stringify(config, null, 2)}\n`, { flag: 'wx', mode: 0o600 })
    renameSync(tempPath, configPath)
    const saved = readConfig(configPath)
    const expectedRole = command === 'save'
      ? role
      : undefined
    if (saved.projects[projectDir] !== resolvedFileKey || saved.pendingSetup?.[projectDir] !== expectedRole) {
      throw new Error('Failed to verify the saved setup state')
    }
    return inspect(saved, projectDir)
  }
  finally {
    rmSync(tempPath, { force: true })
    rmSync(lockPath, { force: true })
  }
}

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      'project-dir': {
        type: 'string',
        default: process.cwd(),
      },
      'config': {
        type: 'string',
        default: resolve(homedir(), '.agents/.figma-projects.json'),
      },
      'file-url': { type: 'string' },
      'file-key': { type: 'string' },
      'role': { type: 'string' },
      'initialize': { type: 'boolean', default: false },
    },
  })
  const [command] = positionals
  if (positionals.length !== 1 || !['check', 'save', 'complete'].includes(command)) {
    throw new Error('Usage: node setup.mjs <check|save|complete> [--project-dir <path>] [--file-url <url> | --file-key <key>] [--role <designer|developer|both>] [--initialize]')
  }
  const projectDir = resolve(values['project-dir'])
  if (!statSync(projectDir).isDirectory()) {
    throw new Error(`Expected a project directory: ${projectDir}`)
  }
  if (command === 'complete' && (!values['file-key'] || values['file-url'] !== undefined)) {
    throw new Error('Expected --file-key for complete')
  }
  if (command !== 'complete' && values['file-key'] !== undefined) {
    throw new Error('Use --file-url for check or save')
  }
  const fileKey = values['file-key'] ?? parseFileKey(values['file-url'])
  const role = values.role
  if (role && !roles.some(item => item.value === role)) {
    throw new Error(`Invalid role: ${role}`)
  }
  const configPath = resolve(values.config)
  const result = command === 'check'
    ? inspect(readConfig(configPath), projectDir, fileKey, role, values.initialize)
    : updateMapping(command, configPath, projectDir, fileKey, role)
  console.log(JSON.stringify(result))
}
catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
