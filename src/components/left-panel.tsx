'use client'

import { useState } from 'react'
import { Settings, Plus, Trash2, Play, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { AppConfig, AgentStatus, Preset } from '@/lib/types'

interface LeftPanelProps {
  config: AppConfig
  topic: string
  status: AgentStatus
  onTopicChange: (topic: string) => void
  onConfigChange: (config: AppConfig) => void
  onGenerate: () => void
  onStop: () => void
  onOpenSettings: () => void
}

export function LeftPanel({
  config,
  topic,
  status,
  onTopicChange,
  onConfigChange,
  onGenerate,
  onStop,
  onOpenSettings,
}: LeftPanelProps) {
  const [addingPreset, setAddingPreset] = useState(false)
  const [newName, setNewName] = useState('')
  const [newUrl, setNewUrl] = useState('')

  const activePreset = config.presets.find((p) => p.id === config.activePresetId) ?? null
  const isRunning = status === 'running'

  function selectPreset(preset: Preset) {
    onConfigChange({ ...config, activePresetId: preset.id })
  }

  function deletePreset(id: string) {
    const presets = config.presets.filter((p) => p.id !== id)
    const activePresetId =
      config.activePresetId === id ? (presets[0]?.id ?? null) : config.activePresetId
    onConfigChange({ ...config, presets, activePresetId })
  }

  function saveNewPreset() {
    if (!newName.trim() || !newUrl.trim()) return
    const preset: Preset = {
      id: crypto.randomUUID(),
      name: newName.trim(),
      gemUrl: newUrl.trim(),
    }
    onConfigChange({
      ...config,
      presets: [...config.presets, preset],
      activePresetId: preset.id,
    })
    setNewName('')
    setNewUrl('')
    setAddingPreset(false)
  }

  function cancelAdd() {
    setNewName('')
    setNewUrl('')
    setAddingPreset(false)
  }

  return (
    <div className="flex h-full w-[280px] shrink-0 flex-col border-r border-border bg-sidebar px-3 py-4 gap-4">
      {/* Presets section */}
      <div className="flex flex-col gap-1">
        <p className="px-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">
          Presets
        </p>

        {config.presets.map((preset) => (
          <div
            key={preset.id}
            className={cn(
              'group flex items-center gap-2 rounded-lg px-2 py-1.5 cursor-pointer transition-colors',
              preset.id === config.activePresetId
                ? 'bg-accent text-accent-foreground'
                : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
            )}
            onClick={() => selectPreset(preset)}
          >
            <span className="flex-1 truncate text-sm">{preset.name}</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="invisible group-hover:visible text-muted-foreground hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation()
                    deletePreset(preset.id)
                  }}
                >
                  <Trash2 />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete preset</TooltipContent>
            </Tooltip>
          </div>
        ))}

        {addingPreset ? (
          <div className="mt-1 flex flex-col gap-1.5">
            <Input
              autoFocus
              placeholder="Preset name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Input
              placeholder="GEM URL (https://...)"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveNewPreset()}
            />
            <div className="flex gap-1.5">
              <Button size="sm" className="flex-1" onClick={saveNewPreset}>
                Add
              </Button>
              <Button size="sm" variant="outline" onClick={cancelAdd}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="mt-0.5 w-full justify-start gap-1.5 text-muted-foreground"
            onClick={() => setAddingPreset(true)}
          >
            <Plus />
            Add preset
          </Button>
        )}
      </div>

      <Separator />

      {/* Active preset info */}
      {activePreset && (
        <div className="px-1 flex flex-col gap-0.5">
          <p className="text-xs text-muted-foreground">Active</p>
          <p className="text-sm font-medium truncate">{activePreset.name}</p>
          <p className="text-xs text-muted-foreground truncate">{activePreset.gemUrl}</p>
        </div>
      )}

      {/* Topic input */}
      <div className="flex flex-col gap-1.5 flex-1">
        <Label htmlFor="topic">Topic / Prompt</Label>
        <Textarea
          id="topic"
          value={topic}
          onChange={(e) => onTopicChange(e.target.value)}
          placeholder="Describe what to generate..."
          className="flex-1 min-h-[80px] resize-none"
        />
      </div>

      {/* Generate / Stop button */}
      <Button
        className="w-full"
        variant={isRunning ? 'outline' : 'default'}
        disabled={!activePreset && !isRunning}
        onClick={isRunning ? onStop : onGenerate}
      >
        {isRunning ? (
          <>
            <Square />
            Stop
          </>
        ) : (
          <>
            <Play />
            Generate
          </>
        )}
      </Button>

      {/* Settings */}
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start gap-2 text-muted-foreground"
        onClick={onOpenSettings}
      >
        <Settings />
        Settings
      </Button>
    </div>
  )
}
