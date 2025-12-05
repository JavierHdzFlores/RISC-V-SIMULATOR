"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EditorTab } from "./editor-tab"
import { DatapathTab } from "./datapath-tab"
import { SimulationControls } from "./simulation-controls"
import { type ProcessorState, initialProcessorState } from "@/lib/processor-state"
import { executeInstruction } from "@/lib/executor"
import { Cpu } from "lucide-react"

export function RiscVSimulator() {
  const [processorState, setProcessorState] = useState<ProcessorState>(initialProcessorState)
  const [isRunning, setIsRunning] = useState(false)
  const [assemblyCode, setAssemblyCode] = useState("")
  const [assemblyErrors, setAssemblyErrors] = useState<string[]>([])
  const [history, setHistory] = useState<ProcessorState[]>([])
  const [isAssembled, setIsAssembled] = useState(false)
  const [isHalted, setIsHalted] = useState(false)
  const previousPcRef = useRef<number>(-1)

  const isComplete = processorState.pc >= processorState.instructionMemory.length * 4

  useEffect(() => {
    if (!isRunning || isComplete || isHalted) return

    const interval = setInterval(() => {
      setProcessorState((prev) => {
        if (previousPcRef.current === prev.pc) {
          setIsHalted(true)
          setIsRunning(false)
          return prev
        }

        setHistory((h) => [...h.slice(-20), prev])
        previousPcRef.current = prev.pc
        return executeInstruction(prev)
      })
    }, 300)

    return () => clearInterval(interval)
  }, [isRunning, isComplete, isHalted])

  useEffect(() => {
    setIsAssembled(false)
    setIsRunning(false)
    setIsHalted(false)
    previousPcRef.current = -1
  }, [assemblyCode])

  const handleSingleStep = useCallback(() => {
    if (!isAssembled || processorState.instructionMemory.length === 0) return

    if (previousPcRef.current === processorState.pc && previousPcRef.current !== -1) {
      setIsHalted(true)
      return
    }

    setHistory((h) => [...h.slice(-20), processorState])
    previousPcRef.current = processorState.pc
    setProcessorState(executeInstruction(processorState))
  }, [processorState, isAssembled])

  const handleStepBack = useCallback(() => {
    if (history.length > 0) {
      const previous = history[history.length - 1]
      setHistory((h) => h.slice(0, -1))
      setProcessorState(previous)
      setIsHalted(false)
      previousPcRef.current = -1
    }
  }, [history])

  const handleReset = useCallback(() => {
    setIsRunning(false)
    setIsHalted(false)
    setHistory([])
    previousPcRef.current = -1
    setProcessorState((prev) => ({
      ...initialProcessorState,
      instructionMemory: prev.instructionMemory,
    }))
  }, [])

  const handleToggleRunning = useCallback(() => {
    if (!isAssembled || processorState.instructionMemory.length === 0) return
    if (isHalted) return // Don't allow running if halted
    setIsRunning((prev) => !prev)
  }, [isAssembled, processorState.instructionMemory.length, isHalted])

  const handleAssembleSuccess = useCallback(() => {
    setIsAssembled(true)
    setIsRunning(false)
    setIsHalted(false)
    setHistory([])
    previousPcRef.current = -1
  }, [])

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="border-b border-border bg-card px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
            <Cpu className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">RISC-V Simulator</h1>
            <p className="text-sm text-muted-foreground">32-bit Single-Cycle Architecture</p>
          </div>
          {isHalted && (
            <div className="ml-auto px-3 py-1 bg-amber-500/20 text-amber-500 rounded-md text-sm font-medium">
              Programa Detenido (Halt)
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-h-0">
        <Tabs defaultValue="editor" className="flex-1 flex flex-col min-h-0">
          <div className="border-b border-border bg-card px-6">
            <TabsList className="h-12 bg-transparent">
              <TabsTrigger value="editor" className="data-[state=active]:bg-background">
                Editor
              </TabsTrigger>
              <TabsTrigger value="datapath" className="data-[state=active]:bg-background">
                Datapath
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 overflow-hidden min-h-0">
            <TabsContent value="editor" className="h-full m-0 p-6">
              <EditorTab
                code={assemblyCode}
                setCode={setAssemblyCode}
                errors={assemblyErrors}
                setErrors={setAssemblyErrors}
                processorState={processorState}
                setProcessorState={setProcessorState}
                onAssembleSuccess={handleAssembleSuccess}
              />
            </TabsContent>

            <TabsContent value="datapath" className="h-full m-0 p-6 overflow-auto">
              <DatapathTab processorState={processorState} />
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {/* Simulation Controls Footer */}
      <SimulationControls
        processorState={processorState}
        isRunning={isRunning}
        historyLength={history.length}
        onToggleRunning={handleToggleRunning}
        onSingleStep={handleSingleStep}
        onStepBack={handleStepBack}
        onReset={handleReset}
        isAssembled={isAssembled}
        isHalted={isHalted}
      />
    </div>
  )
}
