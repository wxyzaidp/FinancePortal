import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

// Expected format from iOS app
interface AppleCardAccount {
  id: string
  displayName: string
  accountType: string
  balance: number
  currency: string
  lastFour: string
}

interface AppleCardTransaction {
  id: string
  accountId: string
  date: string
  merchantName: string
  amount: number
  currency: string
  category: string
  status: string
}

interface SyncRequest {
  accounts: AppleCardAccount[]
  transactions: AppleCardTransaction[]
  apiKey?: string
}

// Transform Apple Card account to Teller format
function transformAccount(appleAccount: AppleCardAccount) {
  return {
    id: appleAccount.id,
    name: appleAccount.displayName,
    type: appleAccount.accountType === "credit" ? "credit" : "depository",
    subtype: appleAccount.accountType,
    status: "open",
    balance: {
      available: appleAccount.balance.toString(),
      ledger: appleAccount.balance.toString(),
    },
    currency: appleAccount.currency,
    last_four: appleAccount.lastFour,
    institution: {
      id: "apple",
      name: "Apple Card",
    },
    _source: "applecard", // Mark as Apple Card source
  }
}

// Transform Apple Card transaction to Teller format
function transformTransaction(appleTransaction: AppleCardTransaction) {
  return {
    id: appleTransaction.id,
    account_id: appleTransaction.accountId,
    date: appleTransaction.date,
    description: appleTransaction.merchantName,
    amount: appleTransaction.amount.toString(),
    status: appleTransaction.status,
    type: appleTransaction.amount < 0 ? "debit" : "credit",
    details: {
      category: appleTransaction.category,
      processing_status: appleTransaction.status,
    },
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: SyncRequest = await request.json()

    // Optional: Validate API key for security
    const expectedApiKey = process.env.APPLECARD_API_KEY
    if (expectedApiKey && body.apiKey !== expectedApiKey) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Validate required data
    if (!body.accounts || !Array.isArray(body.accounts)) {
      return NextResponse.json(
        { error: "Invalid request: accounts array required" },
        { status: 400 }
      )
    }

    if (!body.transactions || !Array.isArray(body.transactions)) {
      return NextResponse.json(
        { error: "Invalid request: transactions array required" },
        { status: 400 }
      )
    }

    // Transform accounts to Teller format
    const transformedAccounts = body.accounts.map(transformAccount)

    // Transform transactions to Teller format
    const transformedTransactions = body.transactions.map(transformTransaction)

    console.log(`Received ${transformedAccounts.length} Apple Card accounts`)
    console.log(`Received ${transformedTransactions.length} Apple Card transactions`)

    // Store data in a JSON file (for development)
    // In production, you'd use a database
    const fs = await import("fs/promises")
    const path = await import("path")

    const dataDir = path.join(process.cwd(), ".applecard-data")

    // Create directory if it doesn't exist
    try {
      await fs.mkdir(dataDir, { recursive: true })
    } catch (err) {
      // Directory might already exist
    }

    // Store accounts
    const accountsPath = path.join(dataDir, "accounts.json")
    await fs.writeFile(accountsPath, JSON.stringify(transformedAccounts, null, 2))

    // Store transactions
    const transactionsPath = path.join(dataDir, "transactions.json")
    await fs.writeFile(transactionsPath, JSON.stringify(transformedTransactions, null, 2))

    console.log(`Stored Apple Card data in ${dataDir}`)

    // Return the transformed data
    return NextResponse.json({
      success: true,
      message: "Apple Card data synced successfully",
      data: {
        accounts: transformedAccounts,
        transactions: transformedTransactions,
      },
    })
  } catch (error) {
    console.error("Error syncing Apple Card data:", error)
    return NextResponse.json(
      {
        error: "Failed to sync Apple Card data",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    )
  }
}

// GET endpoint to check if API is working
export async function GET() {
  return NextResponse.json({
    message: "Apple Card sync API is ready",
    endpoint: "/api/applecard/sync",
    method: "POST",
  })
}
