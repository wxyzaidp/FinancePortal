import fs from "fs"
import path from "path"

export type TellerClientCredentials = {
  cert: string
  key: string
}

export function normalizePem(value: string): string {
  const trimmed = value.trim()
  const match = trimmed.match(
    /^(-----BEGIN ([A-Z ]+)-----)\s*([A-Za-z0-9+/=\s]+?)\s*(-----END \2-----)$/,
  )

  if (!match) {
    throw new Error("Invalid PEM value")
  }

  const [, header, , encoded, footer] = match
  const body = encoded.replace(/\s+/g, "")
  const lines = body.match(/.{1,64}/g)

  if (!lines?.length) {
    throw new Error("Invalid PEM value")
  }

  return `${header}\n${lines.join("\n")}\n${footer}\n`
}

export function getTellerClientCredentials(): TellerClientCredentials | null {
  const inlineCert = process.env.TELLER_CERT_PEM
  const inlineKey = process.env.TELLER_PRIVATE_KEY_PEM

  if (inlineCert || inlineKey) {
    if (!inlineCert || !inlineKey) {
      throw new Error("Both TELLER_CERT_PEM and TELLER_PRIVATE_KEY_PEM are required")
    }

    return {
      cert: normalizePem(inlineCert),
      key: normalizePem(inlineKey),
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
