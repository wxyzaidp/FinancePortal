import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

/**
 * This endpoint retrieves Apple Card data that was synced from the iOS app.
 * The iOS app stores the data locally, and this endpoint reads from a local store
 * or you can modify it to read from a database.
 *
 * For now, we'll return mock data structure. In production, you'd read from:
 * - Local file system
 * - Database (PostgreSQL, MongoDB, etc.)
 * - Cloud storage
 */

export async function GET(request: NextRequest) {
  try {
    const fs = await import("fs/promises")
    const path = await import("path")

    const dataDir = path.join(process.cwd(), ".applecard-data")

    let transactions = []

    // Try to read transactions
    try {
      const transactionsPath = path.join(dataDir, "transactions.json")
      const transactionsData = await fs.readFile(transactionsPath, "utf-8")
      transactions = JSON.parse(transactionsData)
    } catch (err) {
      console.log("No Apple Card transactions found")
    }

    // Only return Apple Card account if there are transactions
    if (transactions.length === 0) {
      return NextResponse.json({
        accounts: [],
        transactions: [],
      })
    }

    // Calculate balance from transactions
    // For credit cards: negative = purchases (owe), positive = payments (credit)
    const balance = transactions.reduce((sum: number, txn: any) => {
      return sum + parseFloat(txn.amount)
    }, 0)

    // Apple Card account - only returned when data exists
    const appleCardAccount = {
      id: "apple_card_imported",
      enrollment_id: "imported",
      name: "Apple Card",
      type: "credit",
      subtype: "credit_card",
      status: "open",
      last_four: "0000",
      currency: "USD",
      institution: {
        id: "apple",
        name: "Apple Card",
      },
      balance: {
        available: balance.toString(),
        ledger: balance.toString(),
      },
      _source: "applecard",
    }

    return NextResponse.json({
      accounts: [appleCardAccount],
      transactions,
    })
  } catch (error) {
    console.error("Error fetching Apple Card data:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch Apple Card data",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    )
  }
}
