export interface ControlSignals {
  regWrite: boolean
  memToReg: boolean
  memWrite: boolean
  aluSrc: boolean
  branch: boolean
  jump: boolean
  aluOp: string
}

export interface ProcessorState {
  // Registers
  registers: number[] // 32 registers
  pc: number // Program counter

  // Memory
  instructionMemory: number[] // Array of 32-bit instructions
  dataMemory: { [address: number]: number } // Key-value store for data memory

  // Current instruction execution state
  currentInstruction: number
  aluInputA: number
  aluInputB: number
  aluResult: number

  // Control signals
  controlSignals: ControlSignals

  // Visualization state
  activeComponents: string[]
  activeWires: string[]

  // Simulation state
  cycle: number
}

export const initialProcessorState: ProcessorState = {
  registers: new Array(32).fill(0),
  pc: 0,
  instructionMemory: [],
  dataMemory: {},
  currentInstruction: 0,
  aluInputA: 0,
  aluInputB: 0,
  aluResult: 0,
  controlSignals: {
    regWrite: false,
    memToReg: false,
    memWrite: false,
    aluSrc: false,
    branch: false,
    jump: false,
    aluOp: "ADD",
  },
  activeComponents: [],
  activeWires: [],
  cycle: 0,
}
