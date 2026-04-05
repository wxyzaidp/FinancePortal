import { NextRequest, NextResponse } from "next/server"
import { parseOFX, isValidOFX } from "@/lib/ofx-parser"
import { parseAppleCardCSV, isValidCSV } from "@/lib/csv-parser"
import { transformImport } from "@/lib/transaction-transformer"
import { detectDuplicates } from "@/lib/duplicate-detector"
import type { ImportPreview } from "@/types/import"
import type { TellerTransaction } from "@/types/teller"

/**
 * POST /api/applecard/import
 *
 * Parse and preview an OFX or CSV file import
 * Returns preview data with duplicate detection
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { fileContent, accountId } = body

    if (!fileContent || typeof fileContent !== "string") {
      return NextResponse.json(
        { error: "File content is required" },
        { status: 400 }
      )
    }

    // Detect file type
    let fileType: "ofx" | "csv"
    let parsedData

    if (isValidOFX(fileContent)) {
      fileType = "ofx"
      parsedData = await parseOFX(fileContent)
    } else if (isValidCSV(fileContent)) {
      fileType = "csv"
      parsedData = await parseAppleCardCSV(fileContent)
    } else {
      return NextResponse.json(
        { error: "Invalid file format. Please upload an OFX or CSV file from Apple Card." },
        { status: 400 }
      )
    }

    const { account, transactions } = parsedData

    // Transform to Teller format with fixed Apple Card account ID
    const transformed = transformImport(account, transactions, "imported")

    // Override all transaction account_ids to use our fixed Apple Card account
    const fixedAccountId = "apple_card_imported"
    transformed.transactions.forEach(txn => {
      txn.account_id = fixedAccountId
    })

    // Load existing transactions for duplicate detection
    let existingTransactions: TellerTransaction[] = []
    try {
      const dataResponse = await fetch(
        `${request.nextUrl.origin}/api/applecard/data`,
        {
          method: "GET",
        }
      )
      if (dataResponse.ok) {
        const data = await dataResponse.json()
        existingTransactions = data.transactions || []
      }
    } catch (error) {
      console.error("Error loading existing transactions:", error)
      // Continue without duplicate detection
    }

    // Detect duplicates
    const duplicates = detectDuplicates(transactions, existingTransactions)

    // Create preview response
    const preview: ImportPreview = {
      fileType,
      account: account,
      transactions,
      totalTransactions: transactions.length,
      duplicates,
      errors: [],
    }

    return NextResponse.json(preview)
  } catch (error) {
    console.error("Import error:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to process import file",
      },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/applecard/import
 *
 * Confirm and save imported transactions
 * Merges with existing Apple Card data
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { account, transactions, skipDuplicates } = body

    if (!account || !transactions) {
      return NextResponse.json(
        { error: "Account and transactions are required" },
        { status: 400 }
      )
    }

    // Transform to Teller format with fixed Apple Card account ID
    const transformed = transformImport(account, transactions, "imported")

    // Override all transaction account_ids to use our fixed Apple Card account
    const fixedAccountId = "apple_card_imported"
    transformed.transactions.forEach(txn => {
      txn.account_id = fixedAccountId
    })

    // Load existing transactions
    let existingTransactions: TellerTransaction[] = []

    try {
      const dataResponse = await fetch(
        `${request.nextUrl.origin}/api/applecard/data`,
        {
          method: "GET",
        }
      )
      if (dataResponse.ok) {
        const data = await dataResponse.json()
        existingTransactions = data.transactions || []
      }
    } catch (error) {
      console.error("Error loading existing data:", error)
    }

    // Detect duplicates
    let duplicates: any[] = []
    if (skipDuplicates) {
      duplicates = detectDuplicates(transactions, existingTransactions)
      console.log(`Found ${duplicates.length} duplicates out of ${transactions.length} transactions`)
      console.log(`Existing transactions in system: ${existingTransactions.length}`)
      if (duplicates.length > 0) {
        console.log("First duplicate:", duplicates[0])
      }
    }

    // Filter out duplicates if requested
    const duplicateIds = new Set(duplicates.map((d) => d.importTransaction.id))
    const transactionsToImport = transformed.transactions.filter(
      (txn) => !duplicateIds.has(txn.id)
    )

    console.log(`Will import ${transactionsToImport.length} new transactions`)

    // Merge transactions (avoid duplicates by ID)
    const existingTxnIds = new Set(existingTransactions.map((t) => t.id))
    const newTransactions = transactionsToImport.filter(
      (txn) => !existingTxnIds.has(txn.id)
    )
    const mergedTransactions = [...existingTransactions, ...newTransactions]

    // Save transactions only (account is fixed in data endpoint)
    const fs = await import("fs/promises")
    const path = await import("path")

    const dataDir = path.join(process.cwd(), ".applecard-data")

    // Create directory if it doesn't exist
    try {
      await fs.mkdir(dataDir, { recursive: true })
    } catch (err) {
      // Directory might already exist
    }

    // Store transactions
    const transactionsPath = path.join(dataDir, "transactions.json")
    await fs.writeFile(transactionsPath, JSON.stringify(mergedTransactions, null, 2))

    console.log(`Imported ${newTransactions.length} new transactions to ${dataDir}`)

    return NextResponse.json({
      success: true,
      importedCount: newTransactions.length,
      skippedCount: transactions.length - newTransactions.length,
      duplicatesSkipped: duplicates.length,
    })
  } catch (error) {
    console.error("Import save error:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to save imported data",
      },
      { status: 500 }
    )
  }
}
