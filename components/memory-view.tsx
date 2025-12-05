"use client"

import { Card } from "@/components/ui/card"
import type { ProcessorState } from "@/lib/processor-state"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface MemoryViewProps {
  processorState: ProcessorState
}

export function MemoryView({ processorState }: MemoryViewProps) {
  // Get all used data memory addresses
  const dataAddresses = Object.keys(processorState.dataMemory)
    .map(Number)
    .sort((a, b) => a - b)

  // Generate addresses to show (used ones + some empty)
  const displayAddresses = dataAddresses.length > 0 ? dataAddresses : Array.from({ length: 16 }, (_, i) => i * 4)

  return (
    <Card className="p-4 bg-card border-border flex flex-col h-full">
      <Tabs defaultValue="inst" className="flex flex-col flex-1">
        <TabsList className="w-full mb-3">
          <TabsTrigger value="inst" className="flex-1 text-xs">
            Memoria de Instrucciones
          </TabsTrigger>
          <TabsTrigger value="data" className="flex-1 text-xs">
            Memoria de Datos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="inst" className="m-0 flex-1">
          <ScrollArea className="h-full max-h-[400px]">
            <div className="space-y-1 font-mono text-xs pr-4">
              {processorState.instructionMemory.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  No hay instrucciones cargadas.
                  <br />
                  Ensambla el código primero.
                </div>
              ) : (
                processorState.instructionMemory.map((inst, index) => {
                  const addr = index * 4
                  const isCurrentPC = addr === processorState.pc
                  return (
                    <div
                      key={index}
                      className={`flex items-center gap-2 px-3 py-2 rounded transition-colors ${
                        isCurrentPC ? "bg-primary/20 border-l-4 border-primary" : "hover:bg-muted/50"
                      }`}
                    >
                      <span className="text-muted-foreground w-16">0x{addr.toString(16).padStart(4, "0")}</span>
                      <span className={`flex-1 ${isCurrentPC ? "text-primary font-semibold" : "text-foreground"}`}>
                        0x{inst.toString(16).padStart(8, "0").toUpperCase()}
                      </span>
                      <span className="text-muted-foreground text-[10px] w-40 text-right">
                        {inst.toString(2).padStart(32, "0").match(/.{8}/g)?.join(" ")}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="data" className="m-0 flex-1">
          <ScrollArea className="h-full max-h-[400px]">
            <div className="space-y-1 font-mono text-xs pr-4">
              {displayAddresses.length === 0 || Object.keys(processorState.dataMemory).length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  Memoria de datos vacía.
                  <br />
                  Los datos aparecerán después de ejecutar instrucciones SW.
                </div>
              ) : (
                displayAddresses.map((addr) => {
                  const value = processorState.dataMemory[addr] || 0
                  const hasValue = processorState.dataMemory[addr] !== undefined
                  return (
                    <div
                      key={addr}
                      className={`flex justify-between items-center px-3 py-2 rounded transition-colors ${
                        hasValue ? "bg-accent/50" : "hover:bg-muted/50"
                      }`}
                    >
                      <span className="text-muted-foreground">0x{addr.toString(16).padStart(4, "0")}</span>
                      <span className={hasValue ? "text-accent-foreground font-semibold" : "text-foreground"}>
                        0x{(value >>> 0).toString(16).padStart(8, "0").toUpperCase()}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </Card>
  )
}
