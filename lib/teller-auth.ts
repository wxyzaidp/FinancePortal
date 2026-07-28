import fs from "fs"
import path from "path"

export type TellerClientCredentials = {
  cert: string
  key: string
}

export type NormalizePemOptions = {
  allowedLabels?: string[]
  maxBlocks?: number
}

export function normalizePem(value: string, options: NormalizePemOptions = {}): string {
  const expanded = value
    .trim()
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
  const blockPattern = /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/g
  const blocks: string[] = []
  let cursor = 0

  for (const match of expanded.matchAll(blockPattern)) {
    const index = match.index ?? 0
    if (expanded.slice(cursor, index).trim()) {
      throw new Error("Invalid PEM value")
    }

    const [, label, encoded] = match
    if (options.allowedLabels && !options.allowedLabels.includes(label)) {
      throw new Error("Invalid PEM value")
    }

    const body = encoded.replace(/\s+/g, "")
    if (!body || !/^[A-Za-z0-9+/]+={0,2}$/.test(body)) {
      throw new Error("Invalid PEM value")
    }

    const lines = body.match(/.{1,64}/g)
    if (!lines?.length) {
      throw new Error("Invalid PEM value")
    }

    blocks.push(`-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----`)
    cursor = index + match[0].length
  }

  if (!blocks.length || expanded.slice(cursor).trim()) {
    throw new Error("Invalid PEM value")
  }

  if (options.maxBlocks !== undefined && blocks.length > options.maxBlocks) {
    throw new Error("Invalid PEM value")
  }

  return `${blocks.join("\n")}\n`
}

export function getTellerClientCredentials(): TellerClientCredentials | null {
  const inlineCert = process.env.TELLER_CERT_PEM
  const inlineKey = process.env.TELLER_PRIVATE_KEY_PEM

  if (inlineCert || inlineKey) {
    if (!inlineCert || !inlineKey) {
      throw new Error("Both TELLER_CERT_PEM and TELLER_PRIVATE_KEY_PEM are required")
    }

    return {
      cert: normalizePem(inlineCert, { allowedLabels: ["CERTIFICATE"] }),
      key: normalizePem(inlineKey, {
        allowedLabels: ["PRIVATE KEY", "RSA PRIVATE KEY", "EC PRIVATE KEY"],
        maxBlocks: 1,
      }),
    }
  }

  const certPath = process.env.TELLER_CERT_PATH
  const keyPath = process.env.TELLER_KEY_PATH

  if (!certPath && !keyPath) {
    return null
  }

  if (!certPath || !keyPath) {
    throw new Error("Both TELLER_CERT_PATH and TELLER_KEY_PATH are required")
  }

  return {
    cert: fs.readFileSync(path.resolve(process.cwd(), certPath), "utf8"),
    key: fs.readFileSync(path.resolve(process.cwd(), keyPath), "utf8"),
  }
}
