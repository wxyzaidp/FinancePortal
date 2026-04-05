// Teller API Types
export interface TellerAccount {
  id: string
  enrollment_id: string
  name: string
  /** Set in app code when the enrollment needs repair (not from Teller API). */
  _disconnected?: boolean
  type: string
  subtype: string
  status: string
  last_four: string
  currency: string
  institution: {
    id: string
    name: string
  }
  balance?: {
    available?: string
    ledger?: string
  }
}

export interface TellerTransaction {
  id: string
  account_id: string
  date: string
  description: string
  amount: string
  status: string
  type: string
  details: {
    category?: string
    counterparty?: {
      name?: string
      type?: string
    }
    processing_status?: string
  }
}

export interface AccountsResponse {
  accounts: TellerAccount[]
  transactions: TellerTransaction[]
}

export interface TransactionsResponse {
  transactions: TellerTransaction[]
}
