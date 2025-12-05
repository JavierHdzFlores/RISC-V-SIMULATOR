"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import type { ProcessorState } from "@/lib/processor-state"
import { assemble } from "@/lib/assembler"
import { AlertCircle, CheckCircle2 } from "lucide-react"
import { useRef, useState, useEffect } from "react"

interface EditorTabProps {
  code: string
  setCode: (code: string) => void
  errors: string[]
  setErrors: (errors: string[]) => void
  processorState: ProcessorState
  setProcessorState: (state: ProcessorState) => void
  onAssembleSuccess: () => void
}

const exampleProgram = `# Fibonacci - Calcula F(N)
# Calcula el N-ésimo número de Fibonacci
# Resultado final en x12

start:
    addi x5, x0, 10       # N = 10 (calcular F(10))
    addi x10, x0, 0       # F(0) = 0
    addi x11, x0, 1       # F(1) = 1
    addi x6, x0, 0        # contador i = 0
    
loop:
    bge x6, x5, end       # Si i >= N, terminar
    add x12, x10, x11     # F(n) = F(n-1) + F(n-2)
    add x10, x0, x11      # F(n-2) = F(n-1)
    add x11, x0, x12      # F(n-1) = F(n)
    addi x6, x6, 1        # i++
    beq x0, x0, loop      # Repetir

end:
    add x12, x0, x11      # Resultado final en x12
    beq x0, x0, end       # Halt
`

export function EditorTab({
  code,
  setCode,
  errors,
  setErrors,
  processorState,
  setProcessorState,
  onAssembleSuccess,
}: EditorTabProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lineNumbersRef = useRef<HTMLDivElement>(null)
  const [lineCount, setLineCount] = useState(1)
  const [assembleSuccess, setAssembleSuccess] = useState(false)
  const [assembledCount, setAssembledCount] = useState(0)

  useEffect(() => {
    const lines = code.split("\n").length
    setLineCount(lines)
  }, [code])

  const handleScroll = () => {
    if (lineNumbersRef.current && textareaRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop
    }
  }

  useEffect(() => {
    setAssembleSuccess(false)
  }, [code])

  const handleAssemble = () => {
    console.log("[v0] Assembling code:", code)

    if (!code.trim()) {
      setErrors(["Error: No hay código para ensamblar"])
      setAssembleSuccess(false)
      return
    }

    try {
      const result = assemble(code)
      console.log("[v0] Assembly result:", result)

      if (result.errors.length > 0) {
        setErrors(result.errors)
        setAssembleSuccess(false)
        return
      }

      if (result.machineCode.length === 0) {
        setErrors(["Error: No se encontraron instrucciones válidas para ensamblar"])
        setAssembleSuccess(false)
        return
      }

      const newState: ProcessorState = {
        ...processorState,
        pc: 0,
        registers: new Array(32).fill(0),
        dataMemory: new Array(256).fill(0),
        instructionMemory: result.machineCode,
        currentInstruction: result.machineCode[0] || 0,
        controlSignals: {
          regWrite: false,
          memToReg: 0,
          memWrite: false,
          aluSrc: false,
          branch: false,
          jump: false,
          aluOp: 0,
        },
        aluResult: 0,
        activeComponents: [],
      }

      console.log("[v0] New processor state:", newState)
      setProcessorState(newState)
      setErrors([])
      setAssembleSuccess(true)
      setAssembledCount(result.machineCode.length)
      onAssembleSuccess()
    } catch (error) {
      console.log("[v0] Assembly error:", error)
      setErrors([`Error de ensamblaje: ${error instanceof Error ? error.message : "Error desconocido"}`])
      setAssembleSuccess(false)
    }
  }

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Editor de Ensamblador</h2>
          <p className="text-sm text-muted-foreground">Escribe código ensamblador RISC-V RV32I</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCode(exampleProgram)}>
            Cargar Ejemplo
          </Button>
          <Button onClick={handleAssemble}>Ensamblar</Button>
        </div>
      </div>

      <Card className="flex-1 min-h-0 bg-[#1e1e2e] border-border overflow-hidden flex flex-col">
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Line numbers with scroll sync */}
          <div
            ref={lineNumbersRef}
            className="w-12 flex-shrink-0 bg-[#181825] border-r border-border overflow-hidden select-none"
            style={{ overflowY: "hidden" }}
          >
            <div className="py-3 px-2 text-right">
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i + 1} className="font-mono text-sm leading-6 text-muted-foreground/60">
                  {i + 1}
                </div>
              ))}
            </div>
          </div>

          {/* Code editor with both vertical and horizontal scroll */}
          <div className="flex-1 min-h-0 overflow-hidden">
            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onScroll={handleScroll}
              placeholder="Ingresa el código ensamblador RISC-V aquí..."
              spellCheck={false}
              className="w-full h-full py-3 px-4 font-mono text-sm leading-6 
                         bg-transparent text-[#cdd6f4] border-0 resize-none 
                         focus:outline-none focus-visible:ring-0
                         placeholder:text-muted-foreground/40
                         whitespace-pre overflow-auto"
              style={{ tabSize: 4 }}
            />
          </div>
        </div>

        {/* Status bar */}
        <div className="h-7 flex-shrink-0 bg-[#181825] border-t border-border px-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>RISC-V RV32I Assembly</span>
          <span>{lineCount} líneas</span>
        </div>
      </Card>

      {errors.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="font-semibold mb-1">Errores de Ensamblaje:</div>
            {errors.map((error, i) => (
              <div key={i} className="text-sm font-mono">
                {error}
              </div>
            ))}
          </AlertDescription>
        </Alert>
      )}

      {assembleSuccess && errors.length === 0 && (
        <Alert className="bg-green-500/10 border-green-500 text-green-500">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>
            Ensamblado exitosamente: {assembledCount} instrucción(es). Listo para simular.
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
