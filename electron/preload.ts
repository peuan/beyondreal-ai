import { contextBridge, ipcRenderer } from 'electron'
import type { AppConfig } from '../src/lib/types'

contextBridge.exposeInMainWorld('api', {
  getConfig: () => ipcRenderer.invoke('config:get'),

  saveConfig: (config: AppConfig) => ipcRenderer.invoke('config:save', config),

  runAgent: (gemUrl: string, topic: string, apiKey: string) =>
    ipcRenderer.invoke('agent:run', gemUrl, topic, apiKey),

  stopAgent: () => ipcRenderer.invoke('agent:stop'),

  onAgentOutput: (cb: (line: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, line: string) => cb(line)
    ipcRenderer.on('agent:output', listener)
    return () => ipcRenderer.removeListener('agent:output', listener)
  },
})
