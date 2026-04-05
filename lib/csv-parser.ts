import Papa from "papaparse"
import type { ParsedAccount, ParsedTransaction, AppleCardCSVRow } from "@/types/import"
import { v4 as uuidv4 } from "uuid"

export async function parseAppleCardCSV(fileContent: string): Promise<{
  account: ParsedAccount
  transactions: ParsedTransaction[]
}> {
  return new Promise((resolve, reject) => {
    Papa.parse<AppleCardCSVRow>(fileContent, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          if (results.errors.length > 0) {
            console.error("CSV parsing errors:", results.errors)
            throw new Error("CSV file contains errors")
          }

          const rows = results.data
          if (rows.length === 0) {
            throw new Error("CSV file is empty")
          }

          // Validate CSV format (check for Apple Card columns)
          const firstRow = rows[0]
          if (!isAppleCardCSV(firstRow)) {
            throw new Error(
              "CSV file does not match Apple Card format. Expected columns: Transaction Date, Description, Merchant, Category, Type, Amount (USD)"
            )
          }

          // Create account (Apple Card credit card)
          const account: ParsedAccount = {
            accountId: "0000", // We don't have this from CSV
            accountType: "credit",
            currency: "USD",
            institutionName: "Apple Card",
          }

          // Parse transactions
          const transactions: ParsedTransaction[] = rows.map((row) => {
            const amount = parseFloat(row["Amount (USD)"]?.replace(/[^0-9.-]/g, "") || "0")
            const isDebit = amount < 0

            // Generate a pseudo-unique ID from transaction details
            // This will be used for duplicate detection
            const id = generateTransactionId(row)

            return {
              id,
              date: formatCSVDate(row["Transaction Date"]),
              datePosted: row["Clearing Date"]
                ? formatCSVDate(row["Clearing Date"])
                : undefined,
              amount,
              description: row["Merchant"] || row["Description"] || "Unknown",
              memo: row["Description"],
              merchant: row["Merchant"],
              category: row["Category"],
              type: mapCSVType(row["Type"], isDebit),
              status: row["Clearing Date"] ? "posted" : "pending",
            }
          })

          resolve({
            account,
            transactions,
          })
        } catch (error) {
          reject(error)
        }
      },
      error: (error: Error) => {
        reject(new Error(`Failed to parse CSV: ${error.message}`))
      },
    })
  })
}

// Check if CSV has Apple Card columns
function isAppleCardCSV(row: any): boolean {
  const requiredColumns = [
    "Transaction Date",
    "Amount (USD)",
    "Description",
  ]

  return requiredColumns.every((col) => col in row)
}

// Format CSV date (MM/DD/YYYY) to ISO format (YYYY-MM-DD)
function formatCSVDate(csvDate: string): string {
  const parts = csvDate.split("/")
  if (parts.length !== 3) {
    console.warn(`Invalid date format: ${csvDate}`)
    return new Date().toISOString().split("T")[0]
  }

  const [month, day, year] = parts
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
}

// Map CSV transaction type to our type
function mapCSVType(
  csvType: string,
  isDebit: boolean
): "debit" | "credit" | "payment" | "adjustment" {
  const type = csvType?.toLowerCase()

  if (type?.includes("payment")) {
    return "payment"
  } else if (type?.includes("adjustment") || type?.includes("refund")) {
    return "adjustment"
  } else if (type?.includes("purchase") || type?.includes("debit")) {
    return "debit"
  } else if (type?.includes("credit")) {
    return "credit"
  } else {
    // Fallback: use amount sign
    return isDebit ? "debit" : "credit"
  }
}

// Generate a pseudo-unique ID for CSV transactions
// Used for duplicate detection since CSV doesn't have unique IDs like OFX
function generateTransactionId(row: AppleCardCSVRow): string {
  // Create a deterministic ID based on transaction details
  const dateStr = row["Transaction Date"] || ""
  const amount = row["Amount (USD)"] || ""
  const merchant = row["Merchant"] || ""
  const description = row["Description"] || ""

  // Combine fields to create a pseudo-unique identifier
  const combined = `${dateStr}_${amount}_${merchant}_${description}`

  // Create a hash-like string (simple version)
  // In production, you might want to use a proper hash function
  let hash = 0
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // Convert to 32-bit integer
  }

  return `csv_${Math.abs(hash).toString(36)}`
}

// Validate CSV structure
export function isValidCSV(fileContent: string): boolean {
  // Check if it looks like CSV
  const lines = fileContent.trim().split("\n")
  if (lines.length < 2) return false

  // Check if first line contains expected headers
  const header = lines[0].toLowerCase()
  return (
    header.includes("transaction date") ||
    header.includes("amount")
  )
}
