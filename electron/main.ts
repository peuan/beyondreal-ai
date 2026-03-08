import { app, BrowserWindow, ipcMain } from 'electron'
import { spawn, ChildProcess } from 'child_process'
import path from 'path'
import fs from 'fs'
import http from 'http'
import type { AppConfig } from '../src/lib/types'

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

// ── Python binary resolution ────────────────────────────────────────────────

function resolvePython(): string {
  const candidates = [
    'python3',
    'python',
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3',
    '/usr/bin/python3',
  ]
  // Return first one found; spawn will fail gracefully if none works
  for (const bin of candidates) {
    try {
      const { execSync } = require('child_process')
      execSync(`${bin} --version`, { stdio: 'ignore' })
      return bin
    } catch {
      // try next
    }
  }
  return 'python3'
}

// ── IPC handlers ────────────────────────────────────────────────────────────

ipcMain.handle('config:get', () => loadConfig())

ipcMain.handle('config:save', (_event, config: AppConfig) => {
  saveConfig(config)
})

ipcMain.handle('agent:run', (_event, gemUrl: string, topic: string, apiKey: string) => {
  if (agentProcess) {
    agentProcess.kill()
    agentProcess = null
  }

  const pythonBin = resolvePython()
  const scriptPath = app.isPackaged
    ? path.join(process.resourcesPath, 'electron/agent.py')
    : path.join(__dirname, '../electron/agent.py')

  agentProcess = spawn(pythonBin, [scriptPath, gemUrl, topic], {
    env: { ...process.env, LLM_API_KEY: apiKey },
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
    mainWindow?.loadFile(path.join(__dirname, '../out/index.html'))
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
