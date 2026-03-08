import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Preset } from "@/lib/types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function resolveChain(presets: Preset[]): Preset[] {
  if (presets.length === 0) return []
  const pointed = new Set(presets.map(p => p.nextPresetId).filter(Boolean))
  const head = presets.find(p => !pointed.has(p.id))
  if (!head) return presets
  const chain: Preset[] = []
  const seen = new Set<string>()
  let cur: Preset | undefined = head
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id)
    chain.push(cur)
    cur = presets.find(p => p.id === cur!.nextPresetId)
  }
  const inChain = new Set(chain.map(p => p.id))
  presets.filter(p => !inChain.has(p.id)).forEach(p => chain.push(p))
  return chain
}
