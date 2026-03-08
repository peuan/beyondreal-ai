'use client'

import { useState } from 'react'
import { Settings, Plus, Trash2, Play, Square, ArrowDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { resolveChain } from '@/lib/utils'
import type { AppConfig, AgentStatus, Preset, OutputType } from '@/lib/types'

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

const OUTPUT_TYPE_COLORS: Record<OutputType, string> = {
  text: 'text-blue-400 border-blue-400/40',
  image: 'text-purple-400 border-purple-400/40',
  video: 'text-orange-400 border-orange-400/40',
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
  const [newOutputType, setNewOutputType] = useState<OutputType>('text')
  const [newNextPresetId, setNewNextPresetId] = useState<string | null>(null)

  const chain = resolveChain(config.presets)
  const isRunning = status === 'running'

  function deletePreset(id: string) {
    // Also clear any nextPresetId pointing to the deleted preset
    const presets = config.presets
      .filter((p) => p.id !== id)
      .map((p) => ({ ...p, nextPresetId: p.nextPresetId === id ? null : p.nextPresetId }))
    const newChain = resolveChain(presets)
    const activePresetId =
      config.activePresetId === id ? (newChain[0]?.id ?? null) : config.activePresetId
    onConfigChange({ ...config, presets, activePresetId })
  }

  function saveNewPreset() {
    if (!newName.trim() || !newUrl.trim()) return
    const preset: Preset = {
      id: crypto.randomUUID(),
      name: newName.trim(),
      gemUrl: newUrl.trim(),
      outputType: newOutputType,
      nextPresetId: newNextPresetId,
    }
    // If "chain to next" was set, update that preset to point to the new one
    // (We're actually setting newNextPresetId on the NEW preset — meaning new preset → selected preset)
    // Per plan: "chain to next" sets nextPresetId on the new preset
    // Additionally, find the last preset in chain and update it to point here if "append to chain"
    // For simplicity: user picks what the new preset's nextPresetId is
    onConfigChange({
      ...config,
      presets: [...config.presets, preset],
      activePresetId: config.activePresetId,
    })
    setNewName('')
    setNewUrl('')
    setNewOutputType('text')
    setNewNextPresetId(null)
    setAddingPreset(false)
  }

  function cancelAdd() {
    setNewName('')
    setNewUrl('')
    setNewOutputType('text')
    setNewNextPresetId(null)
    setAddingPreset(false)
  }

  return (
    <div className="flex h-full w-[280px] shrink-0 flex-col border-r border-border bg-sidebar px-3 py-4 gap-4">
      {/* Presets section */}
      <div className="flex flex-col gap-1">
        <p className="px-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">
          Pipeline
        </p>

        {chain.map((preset, idx) => (
          <div key={preset.id} className="flex flex-col">
            <div
              className={cn(
                'group flex items-center gap-2 rounded-lg px-2 py-1.5 cursor-pointer transition-colors',
                'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
              )}
            >
              {/* Step number */}
              <span className="shrink-0 text-xs font-bold text-muted-foreground w-4 text-center">
                {idx + 1}
              </span>
              <span className="flex-1 truncate text-sm text-foreground">{preset.name}</span>
              <Badge
                variant="outline"
                className={cn('text-[10px] px-1 py-0 h-4 shrink-0', OUTPUT_TYPE_COLORS[preset.outputType])}
              >
                {preset.outputType}
              </Badge>
              <Tooltip>
                <TooltipTrigger>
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
            {/* Chain arrow between steps */}
            {idx < chain.length - 1 && chain[idx].nextPresetId === chain[idx + 1].id && (
              <div className="flex items-center justify-center py-0.5 text-muted-foreground">
                <ArrowDown className="h-3 w-3" />
              </div>
            )}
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
            />
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">Output type</Label>
              <Select value={newOutputType} onValueChange={(v) => setNewOutputType(v as OutputType)}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">text</SelectItem>
                  <SelectItem value="image">image</SelectItem>
                  <SelectItem value="video">video</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">Chain to next</Label>
              <Select
                value={newNextPresetId ?? '__none__'}
                onValueChange={(v) => setNewNextPresetId(v === '__none__' ? null : v)}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None (last step)</SelectItem>
                  {config.presets.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
        disabled={chain.length === 0 && !isRunning}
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
