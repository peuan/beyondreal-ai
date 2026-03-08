import { app, BrowserWindow, ipcMain } from 'electron'
import { spawn, ChildProcess } from 'child_process'
import path from 'path'
import fs from 'fs'
import http from 'http'
import { config as loadEnv } from 'dotenv'
import type { AppConfig } from '../src/lib/types'

// Load .env from project root (dev) or resources (packaged)
const envPath = app.isPackaged
  ? path.join(process.resourcesPath, '.env')
  : path.join(__dirname, '../../.env')
loadEnv({ path: envPath })

const isDev = !app.isPackaged

let mainWindow: BrowserWindow | null = null
let agentProcess: ChildProcess | null = null

// ── Config helpers ──────────────────────────────────────────────────────────

function configPath(): string {
  return path.join(app.getPath('userData'), 'config.json')
}

function defaultConfig(): AppConfig {
  return { presets: [], apiKey: '', activePresetId: null }
}

function loadConfig(): AppConfig {
  try {
    const raw = fs.readFileSync(configPath(), 'utf-8')
    return { ...defaultConfig(), ...JSON.parse(raw) }
  } catch {
    return defaultConfig()
  }
}

function saveConfig(config: AppConfig): void {
  fs.writeFileSync(configPath(), JSON.stringify(config, null, 2), 'utf-8')
}

// ── uv binary resolution ─────────────────────────────────────────────────────

function resolveUv(): string {
  const candidates = [
    'uv',
    `${process.env.HOME}/.local/bin/uv`,
    '/opt/homebrew/bin/uv',
    '/usr/local/bin/uv',
  ]
  for (const bin of candidates) {
    try {
      const { execSync } = require('child_process')
      execSync(`"${bin}" --version`, { stdio: 'ignore', shell: true })
      return bin
    } catch {
      // try next
    }
  }
  return 'uv'
}

// ── IPC handlers ────────────────────────────────────────────────────────────

ipcMain.handle('config:get', () => loadConfig())

ipcMain.handle('config:save', (_event, config: AppConfig) => {
  saveConfig(config)
})

ipcMain.handle('agent:run', (_event, gemUrl: string, topic: string, apiKey: string) => {
  const resolvedKey = apiKey || process.env.ANTHROPIC_API_KEY || process.env.LLM_API_KEY || ''
  if (agentProcess) {
    agentProcess.kill()
    agentProcess = null
  }

  const uvBin = resolveUv()
  const scriptPath = app.isPackaged
    ? path.join(process.resourcesPath, 'electron/agent.py')
    : path.join(__dirname, '../../electron/agent.py')
  const projectRoot = app.isPackaged
    ? process.resourcesPath
    : path.join(__dirname, '../..')

  agentProcess = spawn(uvBin, ['run', '--project', projectRoot, 'python', scriptPath, gemUrl, topic], {
    env: { ...process.env, LLM_API_KEY: resolvedKey, ANTHROPIC_API_KEY: resolvedKey },
  })

  const sendLine = (line: string) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('agent:output', line.trimEnd())
    }
  }

  agentProcess.stdout?.on('data', (chunk: Buffer) => {
    chunk.toString().split('\n').filter(Boolean).forEach(sendLine)
  })

  agentProcess.stderr?.on('data', (chunk: Buffer) => {
    chunk.toString().split('\n').filter(Boolean).forEach((line) => sendLine(`[stderr] ${line}`))
  })

  agentProcess.on('close', (code) => {
    sendLine(code === 0 ? '[exit:done]' : `[exit:error] exit code ${code}`)
    agentProcess = null
  })
})

ipcMain.handle('agent:stop', () => {
  if (agentProcess) {
    agentProcess.kill()
    agentProcess = null
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('agent:output', '[exit:stopped]')
    }
  }
})

// ── Dev server readiness check ───────────────────────────────────────────────

function waitForDevServer(url: string, timeout = 30000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    function check() {
      http.get(url, (res) => {
        res.resume()
        resolve()
      }).on('error', () => {
        if (Date.now() - start >= timeout) {
          reject(new Error(`Dev server at ${url} did not start within ${timeout}ms`))
        } else {
          setTimeout(check, 300)
        }
      })
    }
    check()
  })
}

// ── Window creation ─────────────────────────────────────────────────────────

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.on('closed', () => {
    if (agentProcess) {
      agentProcess.kill()
      agentProcess = null
    }
    mainWindow = null
  })
}

app.whenReady().then(async () => {
  createWindow()

  if (isDev) {
    await waitForDevServer('http://localhost:3000')
    mainWindow?.loadURL('http://localhost:3000')
    mainWindow?.webContents.openDevTools()
  } else {
    mainWindow?.loadFile(path.join(__dirname, '../../out/index.html'))
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (agentProcess) {
    agentProcess.kill()
    agentProcess = null
  }
  if (process.platform !== 'darwin') app.quit()
})
