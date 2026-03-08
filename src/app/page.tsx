'use client'

import { useEffect, useState, useCallback } from 'react'
import { LeftPanel } from '@/components/left-panel'
import { RightPanel } from '@/components/right-panel'
import { SettingsModal } from '@/components/settings-modal'
import type { AppConfig, AgentStatus } from '@/lib/types'
import { resolveChain } from '@/lib/utils'

const DEFAULT_CONFIG: AppConfig = { presets: [], apiKey: '', activePresetId: null }

export default function Home() {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG)
  const [topic, setTopic] = useState('')
  const [status, setStatus] = useState<AgentStatus>('idle')
  const [logs, setLogs] = useState<string[]>([])
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Load config from Electron on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.api) return
    window.api.getConfig().then((raw) => {
      setConfig({
        ...raw,
        presets: raw.presets?.map((p) => ({
          outputType: 'text' as const,
          nextPresetId: null,
          ...p,
        })) ?? [],
      })
    })
  }, [])

  // Subscribe to agent output
  useEffect(() => {
    if (typeof window === 'undefined' || !window.api) return
    const cleanup = window.api.onAgentOutput((line) => {
      setLogs((prev) => [...prev, line])
      if (line.startsWith('[exit:done]'))    setStatus('done')
      if (line.startsWith('[exit:stopped]')) setStatus('idle')
      if (line.startsWith('[exit:error]'))   setStatus('error')
    })
    return cleanup
  }, [])

  const handleConfigChange = useCallback((next: AppConfig) => {
    setConfig(next)
    if (typeof window !== 'undefined' && window.api) {
      window.api.saveConfig(next)
    }
  }, [])

  function handleGenerate() {
    if (!window.api) {
      setLogs(['[error] Electron API not available — open the app via pnpm electron:dev, not a browser'])
      return
    }
    const chain = resolveChain(config.presets)
    const head = chain[0]
    if (!head) {
      setLogs(['[error] No presets in pipeline — add a preset first'])
      return
    }
    setLogs([`[info] Starting with preset: ${head.name} → ${head.gemUrl}`])
    setStatus('running')
    window.api.runAgent(head.gemUrl, topic, config.apiKey)
  }

  function handleStop() {
    if (!window.api) return
    window.api.stopAgent()
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <LeftPanel
        config={config}
        topic={topic}
        status={status}
        onTopicChange={setTopic}
        onConfigChange={handleConfigChange}
        onGenerate={handleGenerate}
        onStop={handleStop}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <RightPanel status={status} logs={logs} />
      <SettingsModal
        open={settingsOpen}
        config={config}
        onClose={() => setSettingsOpen(false)}
        onConfigChange={handleConfigChange}
      />
    </div>
  )
}
