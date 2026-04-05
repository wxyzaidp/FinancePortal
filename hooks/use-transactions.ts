import { useQuery } from "@tanstack/react-query"
import type { TransactionsResponse } from "@/types/teller"

async function fetchTransactions(accountId: string): Promise<TransactionsResponse> {
  // First, check if this is an Apple Card account
  // Apple Card account IDs from FinanceKit are UUIDs
  try {
    const appleCardResponse = await fetch("/api/applecard/data")

    if (appleCardResponse.ok) {
      const appleCardData = await appleCardResponse.json()

      // Check if this account is an Apple Card account
      const isAppleCardAccount = appleCardData.accounts?.some((acc: any) => acc.id === accountId)

      if (isAppleCardAccount) {
        // Filter transactions for this specific account
        const accountTransactions = (appleCardData.transactions || []).filter(
          (txn: any) => txn.account_id === accountId
        )
        return { transactions: accountTransactions }
      }
    }
  } catch (error) {
    console.error("Error fetching Apple Card transactions:", error)
  }

  // If not Apple Card, try Teller enrollments
  const enrollmentsStr = typeof window !== "undefined"
    ? localStorage.getItem("teller_enrollments")
    : null

  if (!enrollmentsStr) {
    return { transactions: [] }
  }

  const enrollments = JSON.parse(enrollmentsStr) as Array<{
    accessToken: string
    institution: string
    enrollmentId: string
    userId: string
  }>

  // Try each enrollment's token until we find the right one
  for (const enrollment of enrollments) {
    try {
      const response = await fetch(`/api/teller/transactions?accountId=${accountId}`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${enrollment.accessToken}`,
        },
      })

      if (response.ok) {
        return response.json()
      }
    } catch (error) {
      // Try next token
      continue
    }
  }

  // If no token worked, return empty transactions
  return { transactions: [] }
}

export function useTransactions(accountId: string | null) {
  return useQuery({
    queryKey: ["transactions", accountId],
    queryFn: () => fetchTransactions(accountId!),
    enabled: !!accountId, // Only fetch when accountId is available
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  })
}
