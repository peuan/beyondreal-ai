'use client'

import { useEffect, useRef } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import type { AgentStatus } from '@/lib/types'

interface RightPanelProps {
  status: AgentStatus
  logs: string[]
}

function statusConfig(status: AgentStatus): { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; dot: string } {
  switch (status) {
    case 'idle':    return { label: 'Idle',    variant: 'secondary',    dot: 'bg-muted-foreground' }
    case 'running': return { label: 'Running', variant: 'default',      dot: 'bg-primary animate-pulse' }
    case 'done':    return { label: 'Done',    variant: 'outline',      dot: 'bg-foreground' }
    case 'error':   return { label: 'Error',   variant: 'destructive',  dot: 'bg-destructive' }
  }
}

function lineClass(line: string): string {
  if (line.startsWith('[error]'))   return 'text-destructive'
  if (line.startsWith('[stderr]'))  return 'text-yellow-500 dark:text-yellow-400'
  if (line.startsWith('[running]')) return 'text-green-600 dark:text-green-400'
  if (line.startsWith('[done]'))    return 'text-blue-600 dark:text-blue-400'
  if (line.startsWith('[exit'))     return 'text-muted-foreground italic'
  if (line.startsWith('[info]'))    return 'text-muted-foreground'
  return 'text-foreground'
}

export function RightPanel({ status, logs }: RightPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const { label, variant, dot } = statusConfig(status)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  return (
    <div className="flex flex-1 flex-col min-w-0">
      {/* Status bar */}
      <div className="flex items-center gap-2.5 px-4 py-2.5">
        <span className={cn('size-2 rounded-full shrink-0', dot)} />
        <Badge variant={variant}>{label}</Badge>
      </div>

      <Separator />

      {/* Log output */}
      <ScrollArea className="flex-1">
        <div className="p-4 font-mono text-xs leading-5">
          {logs.length === 0 ? (
            <p className="text-muted-foreground italic">Agent output will appear here...</p>
          ) : (
            logs.map((line, i) => (
              <div key={i} className={cn('whitespace-pre-wrap break-all', lineClass(line))}>
                {line}
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>
    </div>
  )
}
