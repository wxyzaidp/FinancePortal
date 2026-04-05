// Types for transaction import feature

export interface ParsedTransaction {
  // Raw transaction data from OFX or CSV
  id: string // FITID from OFX or generated for CSV
  date: string // ISO format YYYY-MM-DD
  datePosted?: string // For OFX
  amount: number
  description: string
  memo?: string
  merchant?: string
  category?: string
  type: "debit" | "credit" | "payment" | "adjustment"
  status: "pending" | "posted"
}

export interface ParsedAccount {
  accountId: string
  accountType: "credit" | "depository"
  balance?: number
  balanceDate?: string
  currency: string
  institutionName: string
}

export interface ImportPreview {
  fileType: "ofx" | "csv"
  account: ParsedAccount
  transactions: ParsedTransaction[]
  totalTransactions: number
  duplicates: DuplicateInfo[]
  errors?: string[]
}

export interface DuplicateInfo {
  importTransaction: ParsedTransaction
  existingTransaction: any // Teller transaction format
  confidence: number // 0-1, how confident we are it's a duplicate
  reason: string // Why it's considered a duplicate
}

export interface ImportResult {
  success: boolean
  importedCount: number
  skippedCount: number
  duplicatesSkipped: number
  errors?: string[]
}

// OFX specific types
export interface OFXData {
  OFX: {
    CREDITCARDMSGSRSV1?: {
      CCSTMTTRNRS: {
        CCSTMTRS: {
          CURDEF: string
          CCACCTFROM: {
            ACCTID: string
          }
          BANKTRANLIST: {
            STMTTRN: Array<{
              TRNTYPE: string
              DTPOSTED: string
              DTUSER?: string
              TRNAMT: string
              FITID: string
              NAME?: string
              MEMO?: string
            }>
          }
          LEDGERBAL?: {
            BALAMT: string
            DTASOF: string
          }
        }
      }
    }
    BANKMSGSRSV1?: {
      STMTTRNRS: {
        STMTRS: {
          CURDEF: string
          BANKACCTFROM: {
            ACCTID: string
          }
          BANKTRANLIST: {
            STMTTRN: Array<{
              TRNTYPE: string
              DTPOSTED: string
              DTUSER?: string
              TRNAMT: string
              FITID: string
              NAME?: string
              MEMO?: string
            }>
          }
          LEDGERBAL?: {
            BALAMT: string
            DTASOF: string
          }
        }
      }
    }
  }
}

// Apple Card CSV format
export interface AppleCardCSVRow {
  "Transaction Date": string
  "Clearing Date": string
  "Description": string
  "Merchant": string
  "Category": string
  "Type": string
  "Amount (USD)": string
  "Purchased By": string
}
