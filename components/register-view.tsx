"use client"

import { Card } from "@/components/ui/card"
import type { ProcessorState } from "@/lib/processor-state"
import { ScrollArea } from "@/components/ui/scroll-area"

interface RegisterViewProps {
  processorState: ProcessorState
}

const registerNames = [
  "zero",
  "ra",
  "sp",
  "gp",
  "tp",
  "t0",
  "t1",
  "t2",
  "s0/fp",
  "s1",
  "a0",
  "a1",
  "a2",
  "a3",
  "a4",
  "a5",
  "a6",
  "a7",
  "s2",
  "s3",
  "s4",
  "s5",
  "s6",
  "s7",
  "s8",
  "s9",
  "s10",
  "s11",
  "t3",
  "t4",
  "t5",
  "t6",
]

export function RegisterView({ processorState }: RegisterViewProps) {
  return (
    <Card className="p-4 bg-card border-border flex flex-col h-full">
      <h3 className="text-sm font-semibold text-foreground mb-3">Banco de Registros (x0-x31)</h3>
      <ScrollArea className="flex-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 font-mono text-xs pr-4">
          {processorState.registers.map((value, index) => (
            <div
              key={index}
              className={`flex justify-between items-center px-3 py-2 rounded transition-colors ${
                value !== 0 && index !== 0 ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/50"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground w-6">x{index}</span>
                <span className="text-muted-foreground text-[10px] w-10">({registerNames[index]})</span>
              </div>
              <span className={`${value !== 0 && index !== 0 ? "text-primary font-semibold" : "text-foreground"}`}>
                0x{(value >>> 0).toString(16).padStart(8, "0").toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      </ScrollArea>
    </Card>
  )
}
