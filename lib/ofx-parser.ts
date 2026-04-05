import OFXParser from "ofx-js"
import type { ParsedAccount, ParsedTransaction, OFXData } from "@/types/import"

export async function parseOFX(fileContent: string): Promise<{
  account: ParsedAccount
  transactions: ParsedTransaction[]
}> {
  try {
    // Parse OFX file
    const ofxData = await OFXParser.parse(fileContent)

    // Extract account and transaction data
    // OFX can contain either credit card or bank account data
    const ccData = ofxData.OFX?.CREDITCARDMSGSRSV1?.CCSTMTTRNRS?.CCSTMTRS
    const bankData = ofxData.OFX?.BANKMSGSRSV1?.STMTTRNRS?.STMTRS

    if (!ccData && !bankData) {
      throw new Error("No account data found in OFX file")
    }

    // Use credit card data if available, otherwise bank data
    const accountData = ccData || bankData
    const isCredit = !!ccData

    // Extract account information
    const accountFrom = isCredit ? ccData?.CCACCTFROM : bankData?.BANKACCTFROM
    const accountId = accountFrom?.ACCTID || "unknown"
    const currency = accountData?.CURDEF || "USD"
    const balance = accountData?.LEDGERBAL?.BALAMT
      ? parseFloat(accountData.LEDGERBAL.BALAMT)
      : undefined
    const balanceDate = accountData?.LEDGERBAL?.DTASOF
      ? formatOFXDate(accountData.LEDGERBAL.DTASOF)
      : undefined

    const account: ParsedAccount = {
      accountId: accountId.slice(-4), // Last 4 digits
      accountType: isCredit ? "credit" : "depository",
      balance,
      balanceDate,
      currency,
      institutionName: "Apple Card", // Hardcoded for now
    }

    // Extract transactions
    const transactionList = accountData?.BANKTRANLIST?.STMTTRN || []
    const transactions: ParsedTransaction[] = transactionList.map((txn: any) => {
      const amount = parseFloat(txn.TRNAMT)
      const isDebit = amount < 0

      return {
        id: txn.FITID, // Financial Institution Transaction ID - unique!
        date: formatOFXDate(txn.DTPOSTED),
        datePosted: txn.DTUSER ? formatOFXDate(txn.DTUSER) : undefined,
        amount,
        description: txn.NAME || txn.MEMO || "Unknown transaction",
        memo: txn.MEMO,
        merchant: txn.NAME,
        type: mapOFXType(txn.TRNTYPE, isDebit),
        status: "posted", // OFX transactions are typically posted
      }
    })

    return {
      account,
      transactions,
    }
  } catch (error) {
    console.error("OFX parsing error:", error)
    throw new Error(`Failed to parse OFX file: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

// Format OFX date (YYYYMMDD or YYYYMMDDHHMMSS) to ISO format (YYYY-MM-DD)
function formatOFXDate(ofxDate: string): string {
  // OFX dates are in format YYYYMMDD or YYYYMMDDHHMMSS
  const year = ofxDate.substring(0, 4)
  const month = ofxDate.substring(4, 6)
  const day = ofxDate.substring(6, 8)

  return `${year}-${month}-${day}`
}

// Map OFX transaction type to our type
function mapOFXType(
  ofxType: string,
  isDebit: boolean
): "debit" | "credit" | "payment" | "adjustment" {
  const type = ofxType?.toUpperCase()

  switch (type) {
    case "DEBIT":
    case "XFER":
    case "DIRECTDEBIT":
    case "ATM":
    case "POS":
    case "CHECK":
      return "debit"

    case "CREDIT":
    case "DEP":
    case "DIRECTDEP":
      return "credit"

    case "PAYMENT":
      return "payment"

    case "INT":
    case "DIV":
    case "FEE":
    case "SRVCHG":
    case "OTHER":
    default:
      // Fallback: use amount sign
      return isDebit ? "debit" : "credit"
  }
}

// Validate OFX file structure
export function isValidOFX(fileContent: string): boolean {
  // Check if file starts with OFX header
  const trimmed = fileContent.trim()
  return (
    trimmed.includes("OFXHEADER") ||
    trimmed.includes("<OFX>") ||
    trimmed.startsWith("<?OFX")
  )
}
