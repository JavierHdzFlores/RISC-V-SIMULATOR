import type { ProcessorState } from "./processor-state"

export function executeInstruction(state: ProcessorState): ProcessorState {
  // Clone state to avoid mutations
  const newState: ProcessorState = {
    ...state,
    registers: [...state.registers],
    dataMemory: { ...state.dataMemory },
    cycle: state.cycle + 1,
  }

  // PC / 4 gives the instruction index
  const instructionIndex = Math.floor(newState.pc / 4)

  // Check if PC is out of bounds
  if (instructionIndex < 0 || instructionIndex >= newState.instructionMemory.length) {
    return newState
  }

  // Fetch
  newState.activeComponents = ["PC", "INST_MEM"]
  newState.activeWires = ["PC_TO_INST_MEM"]
  newState.currentInstruction = newState.instructionMemory[instructionIndex]

  const instruction = newState.currentInstruction

  // Handle NOP (all zeros)
  if (instruction === 0) {
    newState.pc = (newState.pc + 4) >>> 0
    return newState
  }

  // Decode fields
  const opcode = instruction & 0x7f
  const rd = (instruction >> 7) & 0x1f
  const funct3 = (instruction >> 12) & 0x7
  const rs1 = (instruction >> 15) & 0x1f
  const rs2 = (instruction >> 20) & 0x1f
  const funct7 = (instruction >> 25) & 0x7f

  // Sign extend helper
  const signExtend = (value: number, bits: number): number => {
    const signBit = 1 << (bits - 1)
    if (value & signBit) {
      return value | (~0 << bits)
    }
    return value
  }

  // Default control signals
  newState.controlSignals = {
    regWrite: false,
    memToReg: false,
    memWrite: false,
    aluSrc: false,
    branch: false,
    jump: false,
    aluOp: "ADD",
  }

  // R-type: ADD, SUB, AND, OR, XOR, SLL, SRL, SRA, SLT, SLTU
  if (opcode === 0b0110011) {
    newState.controlSignals.regWrite = true
    newState.aluInputA = newState.registers[rs1]
    newState.aluInputB = newState.registers[rs2]

    const a = newState.aluInputA | 0 // signed
    const b = newState.aluInputB | 0 // signed
    const ua = newState.aluInputA >>> 0 // unsigned
    const ub = newState.aluInputB >>> 0 // unsigned

    switch (funct3) {
      case 0b000: // ADD or SUB
        if (funct7 === 0b0100000) {
          newState.controlSignals.aluOp = "SUB"
          newState.aluResult = (a - b) | 0
        } else {
          newState.controlSignals.aluOp = "ADD"
          newState.aluResult = (a + b) | 0
        }
        break
      case 0b001: // SLL
        newState.controlSignals.aluOp = "SLL"
        newState.aluResult = (ua << (ub & 0x1f)) >>> 0
        break
      case 0b010: // SLT
        newState.controlSignals.aluOp = "SLT"
        newState.aluResult = a < b ? 1 : 0
        break
      case 0b011: // SLTU
        newState.controlSignals.aluOp = "SLTU"
        newState.aluResult = ua < ub ? 1 : 0
        break
      case 0b100: // XOR
        newState.controlSignals.aluOp = "XOR"
        newState.aluResult = (a ^ b) >>> 0
        break
      case 0b101: // SRL or SRA
        if (funct7 === 0b0100000) {
          newState.controlSignals.aluOp = "SRA"
          newState.aluResult = (a >> (ub & 0x1f)) | 0
        } else {
          newState.controlSignals.aluOp = "SRL"
          newState.aluResult = (ua >>> (ub & 0x1f)) >>> 0
        }
        break
      case 0b110: // OR
        newState.controlSignals.aluOp = "OR"
        newState.aluResult = (a | b) >>> 0
        break
      case 0b111: // AND
        newState.controlSignals.aluOp = "AND"
        newState.aluResult = (a & b) >>> 0
        break
    }

    if (rd !== 0) {
      newState.registers[rd] = newState.aluResult >>> 0
    }
    newState.pc = (newState.pc + 4) >>> 0
  }
  // I-type arithmetic: ADDI, SLTI, SLTIU, XORI, ORI, ANDI, SLLI, SRLI, SRAI
  else if (opcode === 0b0010011) {
    newState.controlSignals.regWrite = true
    newState.controlSignals.aluSrc = true

    const imm12 = (instruction >> 20) & 0xfff
    const imm = signExtend(imm12, 12)
    const shamt = (instruction >> 20) & 0x1f

    newState.aluInputA = newState.registers[rs1]
    newState.aluInputB = imm

    const a = newState.aluInputA | 0
    const ua = newState.aluInputA >>> 0

    switch (funct3) {
      case 0b000: // ADDI
        newState.controlSignals.aluOp = "ADD"
        newState.aluResult = (a + imm) | 0
        break
      case 0b010: // SLTI
        newState.controlSignals.aluOp = "SLT"
        newState.aluResult = a < imm ? 1 : 0
        break
      case 0b011: // SLTIU
        newState.controlSignals.aluOp = "SLTU"
        newState.aluResult = ua < imm >>> 0 ? 1 : 0
        break
      case 0b100: // XORI
        newState.controlSignals.aluOp = "XOR"
        newState.aluResult = (a ^ imm) >>> 0
        break
      case 0b110: // ORI
        newState.controlSignals.aluOp = "OR"
        newState.aluResult = (a | imm) >>> 0
        break
      case 0b111: // ANDI
        newState.controlSignals.aluOp = "AND"
        newState.aluResult = (a & imm) >>> 0
        break
      case 0b001: // SLLI
        newState.controlSignals.aluOp = "SLL"
        newState.aluResult = (ua << shamt) >>> 0
        break
      case 0b101: // SRLI or SRAI
        if (funct7 === 0b0100000) {
          newState.controlSignals.aluOp = "SRA"
          newState.aluResult = (a >> shamt) | 0
        } else {
          newState.controlSignals.aluOp = "SRL"
          newState.aluResult = (ua >>> shamt) >>> 0
        }
        break
    }

    if (rd !== 0) {
      newState.registers[rd] = newState.aluResult >>> 0
    }
    newState.pc = (newState.pc + 4) >>> 0
  }
  // Load: LB, LH, LW, LBU, LHU
  else if (opcode === 0b0000011) {
    newState.controlSignals.regWrite = true
    newState.controlSignals.memToReg = true
    newState.controlSignals.aluSrc = true
    newState.controlSignals.aluOp = "ADD"

    const imm12 = (instruction >> 20) & 0xfff
    const imm = signExtend(imm12, 12)

    newState.aluInputA = newState.registers[rs1]
    newState.aluInputB = imm
    const addr = ((newState.aluInputA | 0) + imm) >>> 0
    newState.aluResult = addr

    const wordAddr = addr & ~3
    const word = newState.dataMemory[wordAddr] || 0
    let value = 0

    switch (funct3) {
      case 0b000: // LB
        value = signExtend((word >> ((addr & 3) * 8)) & 0xff, 8)
        break
      case 0b001: // LH
        value = signExtend((word >> ((addr & 2) * 8)) & 0xffff, 16)
        break
      case 0b010: // LW
        value = word
        break
      case 0b100: // LBU
        value = (word >> ((addr & 3) * 8)) & 0xff
        break
      case 0b101: // LHU
        value = (word >> ((addr & 2) * 8)) & 0xffff
        break
    }

    if (rd !== 0) {
      newState.registers[rd] = value >>> 0
    }
    newState.pc = (newState.pc + 4) >>> 0
  }
  // S-type Store: SB, SH, SW
  else if (opcode === 0b0100011) {
    newState.controlSignals.memWrite = true
    newState.controlSignals.aluSrc = true
    newState.controlSignals.aluOp = "ADD"

    const imm11_5 = (instruction >> 25) & 0x7f
    const imm4_0 = (instruction >> 7) & 0x1f
    const imm12 = (imm11_5 << 5) | imm4_0
    const imm = signExtend(imm12, 12)

    newState.aluInputA = newState.registers[rs1]
    newState.aluInputB = imm
    const addr = ((newState.aluInputA | 0) + imm) >>> 0
    newState.aluResult = addr

    const valueToStore = newState.registers[rs2] >>> 0
    const wordAddr = addr & ~3
    let currentWord = newState.dataMemory[wordAddr] || 0

    switch (funct3) {
      case 0b000: // SB
        const byteOffset = (addr & 3) * 8
        const byteMask = ~(0xff << byteOffset)
        currentWord = (currentWord & byteMask) | ((valueToStore & 0xff) << byteOffset)
        break
      case 0b001: // SH
        const halfOffset = (addr & 2) * 8
        const halfMask = ~(0xffff << halfOffset)
        currentWord = (currentWord & halfMask) | ((valueToStore & 0xffff) << halfOffset)
        break
      case 0b010: // SW
        currentWord = valueToStore
        break
    }

    newState.dataMemory[wordAddr] = currentWord >>> 0
    newState.pc = (newState.pc + 4) >>> 0
  }
  // B-type Branch: BEQ, BNE, BLT, BGE, BLTU, BGEU
  else if (opcode === 0b1100011) {
    newState.controlSignals.branch = true

    const imm12 = (instruction >> 31) & 0x1
    const imm10_5 = (instruction >> 25) & 0x3f
    const imm4_1 = (instruction >> 8) & 0xf
    const imm11 = (instruction >> 7) & 0x1
    const imm13 = (imm12 << 12) | (imm11 << 11) | (imm10_5 << 5) | (imm4_1 << 1)
    const offset = signExtend(imm13, 13)

    newState.aluInputA = newState.registers[rs1]
    newState.aluInputB = newState.registers[rs2]

    const a = newState.aluInputA | 0 // signed
    const b = newState.aluInputB | 0 // signed
    const ua = newState.aluInputA >>> 0 // unsigned
    const ub = newState.aluInputB >>> 0 // unsigned

    let takeBranch = false

    switch (funct3) {
      case 0b000: // BEQ
        newState.controlSignals.aluOp = "SUB"
        takeBranch = a === b
        break
      case 0b001: // BNE
        newState.controlSignals.aluOp = "SUB"
        takeBranch = a !== b
        break
      case 0b100: // BLT
        newState.controlSignals.aluOp = "SLT"
        takeBranch = a < b
        break
      case 0b101: // BGE
        newState.controlSignals.aluOp = "SLT"
        takeBranch = a >= b
        break
      case 0b110: // BLTU
        newState.controlSignals.aluOp = "SLTU"
        takeBranch = ua < ub
        break
      case 0b111: // BGEU
        newState.controlSignals.aluOp = "SLTU"
        takeBranch = ua >= ub
        break
    }

    newState.aluResult = takeBranch ? 1 : 0

    if (takeBranch) {
      newState.pc = (newState.pc + offset) >>> 0
    } else {
      newState.pc = (newState.pc + 4) >>> 0
    }
  }
  // U-type LUI
  else if (opcode === 0b0110111) {
    newState.controlSignals.regWrite = true
    const imm = instruction & 0xfffff000
    newState.aluResult = imm >>> 0

    if (rd !== 0) {
      newState.registers[rd] = imm >>> 0
    }
    newState.pc = (newState.pc + 4) >>> 0
  }
  // U-type AUIPC
  else if (opcode === 0b0010111) {
    newState.controlSignals.regWrite = true
    const imm = instruction & 0xfffff000
    newState.aluResult = (newState.pc + imm) >>> 0

    if (rd !== 0) {
      newState.registers[rd] = newState.aluResult
    }
    newState.pc = (newState.pc + 4) >>> 0
  }
  // J-type JAL
  else if (opcode === 0b1101111) {
    newState.controlSignals.regWrite = true
    newState.controlSignals.jump = true

    const imm20 = (instruction >> 31) & 0x1
    const imm10_1 = (instruction >> 21) & 0x3ff
    const imm11 = (instruction >> 20) & 0x1
    const imm19_12 = (instruction >> 12) & 0xff
    const imm21 = (imm20 << 20) | (imm19_12 << 12) | (imm11 << 11) | (imm10_1 << 1)
    const offset = signExtend(imm21, 21)

    if (rd !== 0) {
      newState.registers[rd] = (newState.pc + 4) >>> 0
    }
    newState.pc = (newState.pc + offset) >>> 0
    newState.aluResult = newState.pc
  }
  // I-type JALR
  else if (opcode === 0b1100111) {
    newState.controlSignals.regWrite = true
    newState.controlSignals.jump = true

    const imm12 = (instruction >> 20) & 0xfff
    const imm = signExtend(imm12, 12)

    newState.aluInputA = newState.registers[rs1]
    newState.aluInputB = imm

    const target = ((newState.aluInputA | 0) + imm) & ~1

    if (rd !== 0) {
      newState.registers[rd] = (newState.pc + 4) >>> 0
    }
    newState.pc = target >>> 0
    newState.aluResult = newState.pc
  }
  // ECALL / EBREAK
  else if (opcode === 0b1110011) {
    newState.pc = (newState.pc + 4) >>> 0
  }
  // Unknown opcode
  else {
    newState.pc = (newState.pc + 4) >>> 0
  }

  // x0 is always 0
  newState.registers[0] = 0

  return newState
}
