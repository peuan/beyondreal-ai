export type OutputType = 'text' | 'image' | 'video'

export interface Preset {
  id: string
  name: string
  gemUrl: string
  outputType: OutputType
  nextPresetId: string | null
}

export type AgentStatus = 'idle' | 'running' | 'done' | 'error'

export interface AppConfig {
  presets: Preset[]
  apiKey: string
  activePresetId: string | null
}

export interface ElectronAPI {
  getConfig: () => Promise<AppConfig>
  saveConfig: (config: AppConfig) => Promise<void>
  runAgent: (gemUrl: string, topic: string, apiKey: string) => Promise<void>
  stopAgent: () => Promise<void>
  onAgentOutput: (cb: (line: string) => void) => () => void
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
