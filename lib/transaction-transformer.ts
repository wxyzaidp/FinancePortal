import type { ParsedAccount, ParsedTransaction } from "@/types/import"
import type { TellerAccount, TellerTransaction } from "@/types/teller"

/**
 * Transform parsed account data to Teller account format
 */
export function transformAccount(
  parsed: ParsedAccount,
  enrollmentId: string = "imported"
): TellerAccount {
  // Generate a unique account ID based on institution and last 4 digits
  const accountId = `imported_${parsed.institutionName.toLowerCase().replace(/\s+/g, "_")}_${parsed.accountId}`

  return {
    id: accountId,
    enrollment_id: enrollmentId,
    name: `${parsed.institutionName} ${parsed.accountType === "credit" ? "Credit Card" : "Account"}`,
    type: parsed.accountType === "credit" ? "credit" : "depository",
    subtype: parsed.accountType === "credit" ? "credit_card" : "checking",
    status: "open",
    last_four: parsed.accountId,
    currency: parsed.currency,
    institution: {
      id: parsed.institutionName.toLowerCase().replace(/\s+/g, "_"),
      name: parsed.institutionName,
    },
    balance: parsed.balance
      ? {
          ledger: parsed.balance.toString(),
          available: parsed.balance.toString(),
        }
      : undefined,
    _source: "applecard", // Mark as Apple Card source
  } as any
}

/**
 * Transform parsed transaction to Teller transaction format
 */
export function transformTransaction(
  parsed: ParsedTransaction,
  accountId: string
): TellerTransaction {
  return {
    id: parsed.id,
    account_id: accountId,
    date: parsed.date,
    description: parsed.description,
    amount: parsed.amount.toString(),
    status: parsed.status,
    type: mapTransactionType(parsed.type),
    details: {
      category: parsed.category,
      counterparty: parsed.merchant
        ? {
            name: parsed.merchant,
            type: "organization",
          }
        : undefined,
      processing_status: parsed.status,
    },
  }
}

/**
 * Transform multiple transactions
 */
export function transformTransactions(
  parsed: ParsedTransaction[],
  accountId: string
): TellerTransaction[] {
  return parsed.map((txn) => transformTransaction(txn, accountId))
}

/**
 * Map our transaction types to Teller types
 */
function mapTransactionType(
  type: "debit" | "credit" | "payment" | "adjustment"
): string {
  switch (type) {
    case "debit":
      return "card_payment"
    case "credit":
      return "credit"
    case "payment":
      return "payment"
    case "adjustment":
      return "adjustment"
    default:
      return "other"
  }
}

/**
 * Complete transformation from parsed import to Teller format
 */
export function transformImport(
  account: ParsedAccount,
  transactions: ParsedTransaction[],
  enrollmentId: string = "imported"
): {
  account: TellerAccount
  transactions: TellerTransaction[]
} {
  const tellerAccount = transformAccount(account, enrollmentId)
  const tellerTransactions = transformTransactions(transactions, tellerAccount.id)

  return {
    account: tellerAccount,
    transactions: tellerTransactions,
  }
}
