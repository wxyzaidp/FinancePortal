import { useQuery } from "@tanstack/react-query"
import type { AccountsResponse, TellerAccount } from "@/types/teller"

async function fetchAccounts(): Promise<AccountsResponse> {
  // Get all enrollments from localStorage
  const enrollmentsStr = typeof window !== "undefined"
    ? localStorage.getItem("teller_enrollments")
    : null

  if (!enrollmentsStr) {
    return { accounts: [], transactions: [] }
  }

  const enrollments = JSON.parse(enrollmentsStr) as Array<{
    accessToken: string
    institution: string
    enrollmentId: string
    userId: string
  }>

  // Fetch accounts from all enrollments (Teller)
  const accountPromises = enrollments.map(async (enrollment) => {
    try {
      const response = await fetch("/api/teller/accounts", {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${enrollment.accessToken}`,
        },
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))

        // Re-read from localStorage to get the latest cached data
        const latestEnrollmentsStr = typeof window !== "undefined"
          ? localStorage.getItem("teller_enrollments")
          : null

        let cachedAccounts: Array<{ id: string; type: string; subtype: string; name: string }> = []

        if (latestEnrollmentsStr) {
          try {
            const latestEnrollments = JSON.parse(latestEnrollmentsStr)
            const matchingEnrollment = latestEnrollments.find(
              (e: any) => e.enrollmentId === enrollment.enrollmentId
            )
            cachedAccounts = matchingEnrollment?.knownAccounts || []
          } catch {
            // Parsing failed, use empty array
          }
        }

        if (cachedAccounts.length > 0) {
          return cachedAccounts.map((ka) => ({
            id: `disconnected_${ka.id}`,
            enrollment_id: enrollment.enrollmentId,
            name: `${ka.name} (Disconnected)`,
            type: ka.type as "depository" | "credit",
            subtype: ka.subtype,
            status: "closed",
            last_four: "****",
            currency: "USD",
            institution: { id: "disconnected", name: enrollment.institution },
            balance: { available: "0", ledger: "0" },
            _accessToken: enrollment.accessToken,
            _disconnected: true,
            _errorCode: errorData.error?.code || "unknown",
          }))
        }

        return [{
          id: `disconnected_${enrollment.enrollmentId}`,
          enrollment_id: enrollment.enrollmentId,
          name: `${enrollment.institution} (Disconnected)`,
          type: "depository" as const,
          subtype: "checking",
          status: "closed",
          last_four: "****",
          currency: "USD",
          institution: { id: "disconnected", name: enrollment.institution },
          balance: { available: "0", ledger: "0" },
          _accessToken: enrollment.accessToken,
          _disconnected: true,
          _errorCode: errorData.error?.code || "unknown",
        }]
      }

      const data: AccountsResponse = await response.json()
      const accounts = (data.accounts || []).map((account) => ({
        ...account,
        _accessToken: enrollment.accessToken,
      }))

      // Cache account types in localStorage for accurate disconnected placeholders later
      try {
        const stored = localStorage.getItem("teller_enrollments")
        if (stored) {
          const all = JSON.parse(stored)
          const idx = all.findIndex((e: any) => e.enrollmentId === enrollment.enrollmentId)
          if (idx >= 0) {
            all[idx].knownAccounts = accounts.map((a) => ({ id: a.id, type: a.type, subtype: a.subtype, name: a.name }))
            localStorage.setItem("teller_enrollments", JSON.stringify(all))
          }
        }
      } catch {}

      return accounts
    } catch (error) {
      // Return a placeholder for this failed enrollment
      return [{
        id: `error_${enrollment.enrollmentId}`,
        enrollment_id: enrollment.enrollmentId,
        name: `${enrollment.institution} (Error)`,
        type: "credit" as const,
        subtype: "credit_card",
        status: "closed",
        last_four: "****",
        currency: "USD",
        institution: {
          id: "error",
          name: enrollment.institution,
        },
        balance: {
          available: "0",
          ledger: "0",
        },
        _accessToken: enrollment.accessToken,
        _disconnected: true,
        _errorCode: "fetch_failed",
      }]
    }
  })

  // Fetch manual cards from localStorage (includes Apple Card now)
  const manualCardsStr = typeof window !== "undefined"
    ? localStorage.getItem("manual_cards")
    : null
  const manualCards = manualCardsStr ? JSON.parse(manualCardsStr) : []

  // Fetch Apple Card transactions for the chart
  let appleCardTransactions: any[] = []
  try {
    const response = await fetch("/api/applecard/data")
    if (response.ok) {
      const data = await response.json()
      appleCardTransactions = data.transactions || []
    }
  } catch (error) {
    // Silently fail - Apple Card data is optional
  }

  // Wait for all account fetches to complete
  const accountArrays = await Promise.all(accountPromises)

  // Flatten the array of arrays into a single array and add manual cards
  const allAccounts = [...accountArrays.flat(), ...manualCards]

  // For credit card accounts, calculate balance from transactions
  const allCreditCardTransactions: any[] = []

  const accountsWithBalances = await Promise.all(
    allAccounts.map(async (account) => {
      if (account.type !== "credit") {
        return account // Keep bank accounts as-is
      }

      try {
        // Fetch transactions for this credit card
        let transactions: any[] = []

        if (account._source === "applecard") {
          // Already calculated in the API for Apple Card
          return account
        } else {
          // Fetch from Teller
          const txnResponse = await fetch(`/api/teller/transactions?accountId=${account.id}`, {
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${account._accessToken}`,
            },
          })

          if (txnResponse.ok) {
            const txnData = await txnResponse.json()
            transactions = txnData.transactions || []
            // Store transactions for the chart
            allCreditCardTransactions.push(...transactions)
          }
        }

        // Calculate balance from transactions
        const calculatedBalance = transactions.reduce((sum: number, txn: any) => {
          return sum + parseFloat(txn.amount)
        }, 0)

        // Update account balance
        return {
          ...account,
          balance: {
            available: calculatedBalance.toString(),
            ledger: calculatedBalance.toString(),
          },
        }
      } catch (error) {
        return account // Return account as-is if balance calculation fails
      }
    })
  )

  // Combine all transactions (Teller + Apple Card)
  const allTransactions = [...allCreditCardTransactions, ...appleCardTransactions]

  return { accounts: accountsWithBalances, transactions: allTransactions }
}

export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: fetchAccounts,
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes (formerly cacheTime)
    refetchOnWindowFocus: false, // Don't refetch when window regains focus
    refetchOnMount: false, // Don't refetch on component mount if data exists
  })
}
