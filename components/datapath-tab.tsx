"use client"

import type { ProcessorState } from "@/lib/processor-state"
import { RegisterView } from "./register-view"
import { MemoryView } from "./memory-view"
import { Card } from "@/components/ui/card"

interface DatapathTabProps {
  processorState: ProcessorState
}

export function DatapathTab({ processorState }: DatapathTabProps) {
  return (
    <div className="h-full flex flex-col gap-4">
      {/* Status Bar */}
      <Card className="p-4 bg-card border-border">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">PC:</span>
              <span className="font-mono text-sm text-primary font-semibold">
                0x{processorState.pc.toString(16).padStart(8, "0").toUpperCase()}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Ciclo:</span>
              <span className="font-mono text-sm text-foreground font-semibold">{processorState.cycle}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Instrucción actual:</span>
              <span className="font-mono text-sm text-foreground">
                0x{processorState.currentInstruction.toString(16).padStart(8, "0").toUpperCase()}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">ALU Result:</span>
            <span className="font-mono text-sm text-accent-foreground bg-accent px-2 py-1 rounded">
              0x{processorState.aluResult.toString(16).padStart(8, "0").toUpperCase()}
            </span>
          </div>
        </div>
      </Card>

      {/* Registers and Memory side by side */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-0">
        <RegisterView processorState={processorState} />
        <MemoryView processorState={processorState} />
      </div>
    </div>
  )
}
