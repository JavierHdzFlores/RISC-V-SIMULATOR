"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { ProcessorState } from "@/lib/processor-state"
import { Play, Pause, StepForward, RotateCcw, Undo } from "lucide-react"

interface SimulationControlsProps {
  processorState: ProcessorState
  isRunning: boolean
  historyLength: number
  onToggleRunning: () => void
  onSingleStep: () => void
  onStepBack: () => void
  onReset: () => void
  isAssembled: boolean
  isHalted?: boolean
}

export function SimulationControls({
  processorState,
  isRunning,
  historyLength,
  onToggleRunning,
  onSingleStep,
  onStepBack,
  onReset,
  isAssembled,
  isHalted = false,
}: SimulationControlsProps) {
  const canExecute = isAssembled && processorState.instructionMemory.length > 0
  const isComplete = processorState.pc >= processorState.instructionMemory.length * 4

  return (
    <Card className="border-t rounded-none bg-card px-6 py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button onClick={onToggleRunning} disabled={!canExecute || isComplete || isHalted} className="gap-2">
            {isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                Pausar
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Iniciar
              </>
            )}
          </Button>

          <Button
            variant="outline"
            onClick={onSingleStep}
            disabled={!canExecute || isRunning || isComplete || isHalted}
            className="gap-2 bg-transparent"
          >
            <StepForward className="w-4 h-4" />
            Paso a Paso
          </Button>

          <Button
            variant="outline"
            onClick={onStepBack}
            disabled={historyLength === 0 || isRunning}
            className="gap-2 bg-transparent"
          >
            <Undo className="w-4 h-4" />
            Retroceder
          </Button>

          <Button variant="outline" onClick={onReset} disabled={!canExecute} className="gap-2 bg-transparent">
            <RotateCcw className="w-4 h-4" />
            Reiniciar
          </Button>
        </div>

        <div className="flex items-center gap-4 text-sm font-mono">
          {!isAssembled && <div className="text-muted-foreground">Ensambla el código primero</div>}
          {isAssembled && (
            <>
              <div className="text-muted-foreground">
                PC: <span className="text-foreground">0x{processorState.pc.toString(16).padStart(8, "0")}</span>
              </div>
              <div className="text-muted-foreground">
                Ciclo: <span className="text-foreground">{processorState.cycle}</span>
              </div>
              {isHalted && <div className="text-amber-500 font-semibold">Detenido (Halt)</div>}
              {isComplete && !isHalted && <div className="text-green-500 font-semibold">Completado</div>}
            </>
          )}
        </div>
      </div>
    </Card>
  )
}
