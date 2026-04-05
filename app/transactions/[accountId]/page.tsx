"use client"

import * as React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAccounts } from "@/hooks/use-accounts"
import { TransactionsTable } from "@/components/transactions-table"
import { FilterBar } from "@/components/filter-bar"
import { Button } from "@coinbase/cds-web/buttons/Button"
import { Card } from "@/components/ui/card"
import { NavigationBar } from "@coinbase/cds-web/navigation/NavigationBar"
import { IconButton } from "@coinbase/cds-web/buttons/IconButton"
import { Box } from "@coinbase/cds-web/layout/Box"
import { VStack } from "@coinbase/cds-web/layout/VStack"
import { HStack } from "@coinbase/cds-web/layout/HStack"
import { Text } from "@coinbase/cds-web/typography/Text"
import { Icon } from "@coinbase/cds-web/icons/Icon"
import { SearchInput } from "@coinbase/cds-web/controls/SearchInput"
import { CreditCard, Building2, ArrowLeft } from "lucide-react"
import { ImportDialog } from "@/components/import-dialog"

export default function TransactionsPage({ params }: { params: Promise<{ accountId: string }> }) {
  const router = useRouter()
  const { data: accountsData, isLoading } = useAccounts()
  const [searchQuery, setSearchQuery] = useState("")
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  })
  const [accountId, setAccountId] = useState<string>("")
  const [showBalance, setShowBalance] = useState(true)

  // Unwrap params in useEffect
  React.useEffect(() => {
    params.then((p) => setAccountId(p.accountId))
  }, [params])

  const account = accountsData?.accounts.find((acc) => acc.id === accountId)

  // Show loading state while accounts are being fetched or params are being loaded
  if (isLoading || !accountId) {
    return (
      <Box paddingY={8} paddingX={6} width="100%">
        <VStack gap={3} alignItems="center" justifyContent="center" minHeight="400px">
          <Text color="fgMuted">Loading account...</Text>
        </VStack>
      </Box>
    )
  }

  if (!account) {
    return (
      <Box paddingY={8} paddingX={6} width="100%">
        <VStack gap={3} alignItems="center" justifyContent="center" minHeight="400px">
          <Text color="fgMuted">Account not found</Text>
          <Text font="caption" color="fgMuted">
            Looking for: {accountId}
          </Text>
          <Text font="caption" color="fgMuted">
            Available accounts: {accountsData?.accounts.map(a => a.id).join(", ") || "none"}
          </Text>
          <Button onClick={() => router.push("/")} variant="secondary" startIcon="arrowLeft">
            Back to Dashboard
          </Button>
        </VStack>
      </Box>
    )
  }

  const balance = parseFloat(account.balance?.available || account.balance?.ledger || "0")
  const formattedBalance = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: account.currency || "USD",
  }).format(Math.abs(balance))

  const isCredit = account.type === "credit"
  const balanceLabel = isCredit ? "Amount Owed" : "Available Balance"

  // Check if this is the imported Apple Card or a manual card
  const isAppleCard = account.id === "apple_card_imported" || (account as any)._source === "applecard"
  const isManualCard = (account as any)._source === "manual"
  const canImport = isAppleCard || isManualCard

  return (
    <Box display="flex" minHeight="100vh" flexDirection="column" width="100%">
      <NavigationBar
        position="sticky"
        top={0}
        borderedBottom
        start={
          <IconButton
            name="backArrow"
            accessibilityLabel="Back to Dashboard"
            onClick={() => router.push("/")}
            variant="secondary"
            transparent
          />
        }
      />

      <Box as="main" flexGrow={1} width="100%">
        <Box paddingY={8} paddingX={6} width="100%">
          <VStack gap={8} width="100%">
          {/* Account Card Header */}
          <Box
            background="bgAlternate"
            borderRadius={500}
            padding={5}
            bordered
            borderColor="bgLine"
            position="relative"
          >
            {/* Import Button in Top Right Corner */}
            {canImport && (
              <Box position="absolute" style={{ right: '24px', top: '24px' }}>
                <ImportDialog
                  onImportComplete={() => {
                    router.refresh()
                  }}
                />
              </Box>
            )}

            <VStack gap={3} justifyContent="space-between" style={{ minHeight: '120px' }}>
              {/* Top: Balance Info */}
              <VStack gap={0.5}>
                <HStack gap={0.5} alignItems="center">
                  <Text font="label2" color="fgMuted">
                    {balanceLabel}
                  </Text>
                  <Box onClick={() => setShowBalance(!showBalance)} style={{ cursor: 'pointer' }}>
                    <Icon name={showBalance ? "eye" : "hiddenEye"} size="s" color="fgMuted" />
                  </Box>
                </HStack>
                <Text font="display1">
                  {showBalance ? formattedBalance : "••••••"}
                </Text>
              </VStack>

              {/* Bottom: Card Name */}
              <Text font="label2" color="fgMuted">
                {account.institution.name} · {account.name}
              </Text>
            </VStack>
          </Box>

          {/* Search */}
          <SearchInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={() => setSearchQuery("")}
            placeholder="Search transactions..."
          />

          {/* Transactions Table */}
          <TransactionsTable
            accountId={accountId}
            searchQuery={searchQuery}
            dateRange={dateRange}
          />
          </VStack>
        </Box>
      </Box>
    </Box>
  )
}
