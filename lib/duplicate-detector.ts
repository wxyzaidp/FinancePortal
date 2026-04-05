import type { ParsedTransaction, DuplicateInfo } from "@/types/import"
import type { TellerTransaction } from "@/types/teller"

/**
 * Detect duplicate transactions between imported and existing data
 * Only compares against transactions from the same account (apple_card_imported)
 */
export function detectDuplicates(
  importTransactions: ParsedTransaction[],
  existingTransactions: TellerTransaction[]
): DuplicateInfo[] {
  const duplicates: DuplicateInfo[] = []

  // Filter to only Apple Card transactions
  const appleCardTransactions = existingTransactions.filter(
    (txn) => txn.account_id === "apple_card_imported"
  )

  for (const importTxn of importTransactions) {
    const duplicate = findDuplicate(importTxn, appleCardTransactions)
    if (duplicate) {
      duplicates.push(duplicate)
    }
  }

  return duplicates
}

/**
 * Find a duplicate for a single import transaction
 */
function findDuplicate(
  importTxn: ParsedTransaction,
  existingTransactions: TellerTransaction[]
): DuplicateInfo | null {
  let bestMatch: DuplicateInfo | null = null
  let highestConfidence = 0.7 // Minimum threshold for duplicate detection

  for (const existingTxn of existingTransactions) {
    const match = compareTransactions(importTxn, existingTxn)

    if (match.confidence > highestConfidence) {
      highestConfidence = match.confidence
      bestMatch = {
        importTransaction: importTxn,
        existingTransaction: existingTxn,
        confidence: match.confidence,
        reason: match.reason,
      }
    }
  }

  return bestMatch
}

/**
 * Compare two transactions and return confidence score
 */
function compareTransactions(
  importTxn: ParsedTransaction,
  existingTxn: TellerTransaction
): { confidence: number; reason: string } {
  const reasons: string[] = []
  let confidence = 0

  // 1. Check for exact ID match
  // For OFX: Use FITID (reliable unique ID from bank)
  // For CSV: We generate hash-based IDs, so if same transaction is re-imported, ID will match
  if (importTxn.id === existingTxn.id) {
    return {
      confidence: 1.0,
      reason: importTxn.id.startsWith("csv_")
        ? "Same transaction hash (date+amount+merchant)"
        : "Exact transaction ID match (FITID)",
    }
  }

  // 2. Date comparison (exact match required)
  if (importTxn.date === existingTxn.date) {
    confidence += 0.3
    reasons.push("Same date")
  } else {
    // Check if posted date matches
    if (importTxn.datePosted && importTxn.datePosted === existingTxn.date) {
      confidence += 0.25
      reasons.push("Posted date matches")
    } else {
      // Dates don't match closely enough
      return { confidence: 0, reason: "Different dates" }
    }
  }

  // 3. Amount comparison (must be exact)
  const existingAmount = parseFloat(existingTxn.amount)
  if (Math.abs(importTxn.amount - existingAmount) < 0.01) {
    confidence += 0.4
    reasons.push("Same amount")
  } else {
    // Amount doesn't match
    return { confidence: 0, reason: "Different amounts" }
  }

  // 4. Description/Merchant similarity
  const importDesc = (importTxn.merchant || importTxn.description).toLowerCase()
  const existingDesc = (
    existingTxn.details.counterparty?.name || existingTxn.description
  ).toLowerCase()

  const similarity = stringSimilarity(importDesc, existingDesc)
  confidence += similarity * 0.3

  if (similarity > 0.8) {
    reasons.push("Very similar description")
  } else if (similarity > 0.5) {
    reasons.push("Similar description")
  }

  return {
    confidence: Math.min(confidence, 1.0),
    reason: reasons.join(", "),
  }
}

/**
 * Calculate string similarity (0-1) using character-based comparison
 * Simple implementation - can be enhanced with Levenshtein distance
 */
function stringSimilarity(str1: string, str2: string): number {
  // Normalize strings
  const s1 = str1.toLowerCase().trim()
  const s2 = str2.toLowerCase().trim()

  // Exact match
  if (s1 === s2) return 1.0

  // Check if one contains the other
  if (s1.includes(s2) || s2.includes(s1)) {
    return 0.9
  }

  // Character overlap comparison
  const set1 = new Set(s1.split(""))
  const set2 = new Set(s2.split(""))

  const intersection = new Set([...set1].filter((x) => set2.has(x)))
  const union = new Set([...set1, ...set2])

  // Jaccard similarity
  return intersection.size / union.size
}

/**
 * Filter out duplicates from import transactions
 */
export function removeDuplicates(
  importTransactions: ParsedTransaction[],
  duplicates: DuplicateInfo[]
): ParsedTransaction[] {
  const duplicateIds = new Set(duplicates.map((d) => d.importTransaction.id))
  return importTransactions.filter((txn) => !duplicateIds.has(txn.id))
}

/**
 * Get statistics about duplicates
 */
export function getDuplicateStats(duplicates: DuplicateInfo[]): {
  total: number
  highConfidence: number
  mediumConfidence: number
  lowConfidence: number
} {
  return {
    total: duplicates.length,
    highConfidence: duplicates.filter((d) => d.confidence >= 0.9).length,
    mediumConfidence: duplicates.filter(
      (d) => d.confidence >= 0.7 && d.confidence < 0.9
    ).length,
    lowConfidence: duplicates.filter((d) => d.confidence < 0.7).length,
  }
}
