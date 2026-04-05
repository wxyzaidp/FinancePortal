// Splitwise API Types
export interface SplitwiseUser {
  user_id: number
  first_name: string
  last_name?: string
  email?: string
}

// Split method types
export type SplitMethod = "equally" | "unequally" | "by_shares" | "by_percentage" | "reimbursement"

// Participant in an expense
export interface ExpenseParticipant {
  user_id: number
  first_name: string
  last_name?: string
  picture?: {
    small?: string
    medium?: string
    large?: string
  }
  // For unequal splits - exact dollar amount this person owes
  owed_amount?: string
  // For share-based splits - number of shares
  shares?: number
  // For percentage-based splits - percentage (0-100)
  percentage?: number
  // What this person actually paid
  paid_share?: string
  // What this person owes (calculated)
  owed_share?: string
}

export interface CreateExpenseRequest {
  cost: string
  description: string
  details?: string // Notes/additional details
  currency_code?: string
  date?: string
  group_id?: number
  split_equally?: boolean

  // Split configuration
  split_method?: SplitMethod
  paid_by_user_id?: number // User ID of who paid (from participants)

  // Participants with split details
  participants?: ExpenseParticipant[]

  // Receipt/photo
  receipt_image?: string // Base64 encoded image

  // Legacy support (for backward compatibility)
  friend_id?: number
  split_type?: "equal" | "custom"
  paid_by?: "you" | "friend" | "split"
  users?: Array<{
    user_id: number
    paid_share?: string
    owed_share?: string
  }>
}

export interface SplitwiseExpense {
  id: number
  description: string
  cost: string
  currency_code: string
  date: string
  created_at: string
  updated_at: string
  deleted_at?: string
  category?: {
    id: number
    name: string
  }
  users: Array<{
    user: SplitwiseUser
    paid_share: string
    owed_share: string
    net_balance: string
  }>
}

export interface CreateExpenseResponse {
  expenses: SplitwiseExpense[]
}
