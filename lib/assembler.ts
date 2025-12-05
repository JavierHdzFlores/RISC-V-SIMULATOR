export interface AssemblyResult {
  machineCode: number[]
  errors: string[]
}

// Register mapping
const registerMap: { [key: string]: number } = {
  x0: 0,
  zero: 0,
  x1: 1,
  ra: 1,
  x2: 2,
  sp: 2,
  x3: 3,
  gp: 3,
  x4: 4,
  tp: 4,
  x5: 5,
  t0: 5,
  x6: 6,
  t1: 6,
  x7: 7,
  t2: 7,
  x8: 8,
  s0: 8,
  fp: 8,
  x9: 9,
  s1: 9,
  x10: 10,
  a0: 10,
  x11: 11,
  a1: 11,
  x12: 12,
  a2: 12,
  x13: 13,
  a3: 13,
  x14: 14,
  a4: 14,
  x15: 15,
  a5: 15,
  x16: 16,
  a6: 16,
  x17: 17,
  a7: 17,
  x18: 18,
  s2: 18,
  x19: 19,
  s3: 19,
  x20: 20,
  s4: 20,
  x21: 21,
  s5: 21,
  x22: 22,
  s6: 22,
  x23: 23,
  s7: 23,
  x24: 24,
  s8: 24,
  x25: 25,
  s9: 25,
  x26: 26,
  s10: 26,
  x27: 27,
  s11: 27,
  x28: 28,
  t3: 28,
  x29: 29,
  t4: 29,
  x30: 30,
  t5: 30,
  x31: 31,
  t6: 31,
}

function parseRegister(reg: string): number {
  const regName = reg.toLowerCase().trim()
  if (regName in registerMap) {
    return registerMap[regName]
  }
  throw new Error(`Invalid register: ${reg}`)
}

function parseImmediate(imm: string): number {
  const trimmed = imm.trim()
  if (trimmed.startsWith("0x")) {
    return Number.parseInt(trimmed, 16)
  }
  return Number.parseInt(trimmed, 10)
}

// Encode R-type instruction
function encodeRType(opcode: number, rd: number, funct3: number, rs1: number, rs2: number, funct7: number): number {
  return (funct7 << 25) | (rs2 << 20) | (rs1 << 15) | (funct3 << 12) | (rd << 7) | opcode
}

// Encode I-type instruction
function encodeIType(opcode: number, rd: number, funct3: number, rs1: number, imm: number): number {
  // Sign extend immediate to 12 bits
  const imm12 = imm & 0xfff
  return (imm12 << 20) | (rs1 << 15) | (funct3 << 12) | (rd << 7) | opcode
}

// Encode S-type instruction
function encodeSType(opcode: number, funct3: number, rs1: number, rs2: number, imm: number): number {
  const imm12 = imm & 0xfff
  const imm_11_5 = (imm12 >> 5) & 0x7f
  const imm_4_0 = imm12 & 0x1f
  return (imm_11_5 << 25) | (rs2 << 20) | (rs1 << 15) | (funct3 << 12) | (imm_4_0 << 7) | opcode
}

// Encode B-type instruction
function encodeBType(opcode: number, funct3: number, rs1: number, rs2: number, imm: number): number {
  const imm13 = imm & 0x1ffe // Branch offset must be even
  const imm12 = (imm13 >> 12) & 0x1
  const imm10_5 = (imm13 >> 5) & 0x3f
  const imm4_1 = (imm13 >> 1) & 0xf
  const imm11 = (imm13 >> 11) & 0x1
  return (
    (imm12 << 31) | (imm10_5 << 25) | (rs2 << 20) | (rs1 << 15) | (funct3 << 12) | (imm4_1 << 8) | (imm11 << 7) | opcode
  )
}

// Encode U-type instruction
function encodeUType(opcode: number, rd: number, imm: number): number {
  const imm20 = (imm >> 12) & 0xfffff
  return (imm20 << 12) | (rd << 7) | opcode
}

// Encode J-type instruction
function encodeJType(opcode: number, rd: number, imm: number): number {
  const imm21 = imm & 0x1ffffe
  const imm20 = (imm21 >> 20) & 0x1
  const imm10_1 = (imm21 >> 1) & 0x3ff
  const imm11 = (imm21 >> 11) & 0x1
  const imm19_12 = (imm21 >> 12) & 0xff
  return (imm20 << 31) | (imm19_12 << 12) | (imm11 << 20) | (imm10_1 << 21) | (rd << 7) | opcode
}

function assembleLine(
  line: string,
  lineNumber: number,
  labels: Map<string, number>,
  currentAddress: number,
): number | null {
  // Remove comments and trim
  const cleanLine = line.split("#")[0].trim()
  if (!cleanLine) return null

  // Check for label
  if (cleanLine.endsWith(":")) {
    return null // Labels are handled in first pass
  }

  // Parse instruction
  const parts = cleanLine.split(/[\s,()]+/).filter((p) => p)
  const instr = parts[0].toLowerCase()

  try {
    if (instr === "nop") {
      return encodeIType(0b0010011, 0, 0b000, 0, 0)
    } else if (instr === "mv") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      return encodeIType(0b0010011, rd, 0b000, rs1, 0)
    } else if (instr === "li") {
      const rd = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      return encodeIType(0b0010011, rd, 0b000, 0, imm)
    } else if (instr === "j") {
      const target = parts[1]
      let offset: number
      if (labels.has(target)) {
        offset = labels.get(target)! - currentAddress
      } else {
        offset = parseImmediate(target)
      }
      return encodeJType(0b1101111, 0, offset)
    } else if (instr === "jr") {
      const rs1 = parseRegister(parts[1])
      return encodeIType(0b1100111, 0, 0b000, rs1, 0)
    } else if (instr === "ret") {
      return encodeIType(0b1100111, 0, 0b000, 1, 0) // ra = x1
    }
    // R-type instructions
    else if (instr === "add") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b000, rs1, rs2, 0b0000000)
    } else if (instr === "sub") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b000, rs1, rs2, 0b0100000)
    } else if (instr === "and") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b111, rs1, rs2, 0b0000000)
    } else if (instr === "or") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b110, rs1, rs2, 0b0000000)
    } else if (instr === "xor") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b100, rs1, rs2, 0b0000000)
    } else if (instr === "sll") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b001, rs1, rs2, 0b0000000)
    } else if (instr === "srl") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b101, rs1, rs2, 0b0000000)
    } else if (instr === "sra") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b101, rs1, rs2, 0b0100000)
    } else if (instr === "slt") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b010, rs1, rs2, 0b0000000)
    } else if (instr === "sltu") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const rs2 = parseRegister(parts[3])
      return encodeRType(0b0110011, rd, 0b011, rs1, rs2, 0b0000000)
    }
    // I-type instructions
    else if (instr === "addi") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const imm = parseImmediate(parts[3])
      return encodeIType(0b0010011, rd, 0b000, rs1, imm)
    } else if (instr === "andi") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const imm = parseImmediate(parts[3])
      return encodeIType(0b0010011, rd, 0b111, rs1, imm)
    } else if (instr === "ori") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const imm = parseImmediate(parts[3])
      return encodeIType(0b0010011, rd, 0b110, rs1, imm)
    } else if (instr === "xori") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const imm = parseImmediate(parts[3])
      return encodeIType(0b0010011, rd, 0b100, rs1, imm)
    } else if (instr === "slti") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const imm = parseImmediate(parts[3])
      return encodeIType(0b0010011, rd, 0b010, rs1, imm)
    } else if (instr === "sltiu") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const imm = parseImmediate(parts[3])
      return encodeIType(0b0010011, rd, 0b011, rs1, imm)
    } else if (instr === "slli") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const shamt = parseImmediate(parts[3]) & 0x1f
      return (0b0000000 << 25) | (shamt << 20) | (rs1 << 15) | (0b001 << 12) | (rd << 7) | 0b0010011
    } else if (instr === "srli") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const shamt = parseImmediate(parts[3]) & 0x1f
      return (0b0000000 << 25) | (shamt << 20) | (rs1 << 15) | (0b101 << 12) | (rd << 7) | 0b0010011
    } else if (instr === "srai") {
      const rd = parseRegister(parts[1])
      const rs1 = parseRegister(parts[2])
      const shamt = parseImmediate(parts[3]) & 0x1f
      return (0b0100000 << 25) | (shamt << 20) | (rs1 << 15) | (0b101 << 12) | (rd << 7) | 0b0010011
    }
    // Load instructions
    else if (instr === "lw") {
      const rd = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      const rs1 = parseRegister(parts[3])
      return encodeIType(0b0000011, rd, 0b010, rs1, imm)
    } else if (instr === "lb") {
      const rd = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      const rs1 = parseRegister(parts[3])
      return encodeIType(0b0000011, rd, 0b000, rs1, imm)
    } else if (instr === "lh") {
      const rd = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      const rs1 = parseRegister(parts[3])
      return encodeIType(0b0000011, rd, 0b001, rs1, imm)
    } else if (instr === "lbu") {
      const rd = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      const rs1 = parseRegister(parts[3])
      return encodeIType(0b0000011, rd, 0b100, rs1, imm)
    } else if (instr === "lhu") {
      const rd = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      const rs1 = parseRegister(parts[3])
      return encodeIType(0b0000011, rd, 0b101, rs1, imm)
    }
    // Store instructions
    else if (instr === "sw") {
      const rs2 = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      const rs1 = parseRegister(parts[3])
      return encodeSType(0b0100011, 0b010, rs1, rs2, imm)
    } else if (instr === "sb") {
      const rs2 = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      const rs1 = parseRegister(parts[3])
      return encodeSType(0b0100011, 0b000, rs1, rs2, imm)
    } else if (instr === "sh") {
      const rs2 = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      const rs1 = parseRegister(parts[3])
      return encodeSType(0b0100011, 0b001, rs1, rs2, imm)
    }
    // Branch instructions
    else if (instr === "beq") {
      const rs1 = parseRegister(parts[1])
      const rs2 = parseRegister(parts[2])
      const target = parts[3]
      let offset: number
      if (labels.has(target)) {
        offset = labels.get(target)! - currentAddress
      } else {
        offset = parseImmediate(target)
      }
      return encodeBType(0b1100011, 0b000, rs1, rs2, offset)
    } else if (instr === "bne") {
      const rs1 = parseRegister(parts[1])
      const rs2 = parseRegister(parts[2])
      const target = parts[3]
      let offset: number
      if (labels.has(target)) {
        offset = labels.get(target)! - currentAddress
      } else {
        offset = parseImmediate(target)
      }
      return encodeBType(0b1100011, 0b001, rs1, rs2, offset)
    } else if (instr === "blt") {
      const rs1 = parseRegister(parts[1])
      const rs2 = parseRegister(parts[2])
      const target = parts[3]
      let offset: number
      if (labels.has(target)) {
        offset = labels.get(target)! - currentAddress
      } else {
        offset = parseImmediate(target)
      }
      return encodeBType(0b1100011, 0b100, rs1, rs2, offset)
    } else if (instr === "bge") {
      const rs1 = parseRegister(parts[1])
      const rs2 = parseRegister(parts[2])
      const target = parts[3]
      let offset: number
      if (labels.has(target)) {
        offset = labels.get(target)! - currentAddress
      } else {
        offset = parseImmediate(target)
      }
      return encodeBType(0b1100011, 0b101, rs1, rs2, offset)
    } else if (instr === "bltu") {
      const rs1 = parseRegister(parts[1])
      const rs2 = parseRegister(parts[2])
      const target = parts[3]
      let offset: number
      if (labels.has(target)) {
        offset = labels.get(target)! - currentAddress
      } else {
        offset = parseImmediate(target)
      }
      return encodeBType(0b1100011, 0b110, rs1, rs2, offset)
    } else if (instr === "bgeu") {
      const rs1 = parseRegister(parts[1])
      const rs2 = parseRegister(parts[2])
      const target = parts[3]
      let offset: number
      if (labels.has(target)) {
        offset = labels.get(target)! - currentAddress
      } else {
        offset = parseImmediate(target)
      }
      return encodeBType(0b1100011, 0b111, rs1, rs2, offset)
    }
    // U-type instructions
    else if (instr === "lui") {
      const rd = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      return encodeUType(0b0110111, rd, imm)
    } else if (instr === "auipc") {
      const rd = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      return encodeUType(0b0010111, rd, imm)
    }
    // J-type instructions
    else if (instr === "jal") {
      if (parts.length === 2) {
        // jal offset -> jal ra, offset
        const target = parts[1]
        let offset: number
        if (labels.has(target)) {
          offset = labels.get(target)! - currentAddress
        } else {
          offset = parseImmediate(target)
        }
        return encodeJType(0b1101111, 1, offset) // ra = x1
      } else {
        const rd = parseRegister(parts[1])
        const target = parts[2]
        let offset: number
        if (labels.has(target)) {
          offset = labels.get(target)! - currentAddress
        } else {
          offset = parseImmediate(target)
        }
        return encodeJType(0b1101111, rd, offset)
      }
    } else if (instr === "jalr") {
      const rd = parseRegister(parts[1])
      const imm = parseImmediate(parts[2])
      const rs1 = parseRegister(parts[3])
      return encodeIType(0b1100111, rd, 0b000, rs1, imm)
    } else if (instr === "ecall") {
      return 0b00000000000000000000000001110011
    } else if (instr === "ebreak") {
      return 0b00000000000100000000000001110011
    } else {
      throw new Error(`Unknown instruction: ${instr}`)
    }
  } catch (error) {
    throw new Error(`Line ${lineNumber}: ${error instanceof Error ? error.message : "Parse error"}`)
  }
}

export function assemble(code: string): AssemblyResult {
  const lines = code.split("\n")
  const machineCode: number[] = []
  const errors: string[] = []
  const labels = new Map<string, number>()

  // First pass: collect labels
  let address = 0
  for (let i = 0; i < lines.length; i++) {
    const cleanLine = lines[i].split("#")[0].trim()
    if (!cleanLine) continue

    if (cleanLine.endsWith(":")) {
      const label = cleanLine.slice(0, -1)
      labels.set(label, address)
    } else {
      address += 4
    }
  }

  // Second pass: assemble instructions
  address = 0
  for (let i = 0; i < lines.length; i++) {
    try {
      const instruction = assembleLine(lines[i], i + 1, labels, address)
      if (instruction !== null) {
        machineCode.push(instruction)
        address += 4
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Unknown error")
    }
  }

  return { machineCode, errors }
}
