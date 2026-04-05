"use client"

import { useAccounts } from "@/hooks/use-accounts"
import { Fallback } from '@coinbase/cds-web/layout/Fallback'
import { useMemo, useState, useEffect } from "react"
import { Card, CardBody } from '@coinbase/cds-web/cards'
import { IconButton } from '@coinbase/cds-web/buttons'
import { Icon } from '@coinbase/cds-web/icons'
import { Box, HStack, VStack, Divider } from '@coinbase/cds-web/layout'
import { TextTitle1, TextCaption, TextLabel2 } from '@coinbase/cds-web/typography'

export function StatsOverview() {
  const { data: accountsData, isLoading: loadingAccounts } = useAccounts()
  const [isBalanceVisible, setIsBalanceVisible] = useState(false)
  const [isSpendingVisible, setIsSpendingVisible] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const totalBalance = useMemo(() => {
    if (!accountsData?.accounts) return 0
    return accountsData.accounts.reduce((sum, account) => {
      const balance = parseFloat(account.balance?.available || account.balance?.ledger || "0")
      return sum + Math.abs(balance)
    }, 0)
  }, [accountsData])

  const monthlySpending = useMemo(() => 0, [])

  // Don't render on server to avoid hydration mismatch
  if (!mounted) {
    return null
  }

  if (loadingAccounts) {
    return (
      <Card size="large" style={{ width: '100%' }}>
        <HStack alignItems="stretch" style={{ width: '100%' }}>
          <Box paddingY={2} style={{ flex: 1, paddingInline: 'var(--space-3)' }}>
            <VStack gap={1.5}>
              <Fallback width={100} height={16} />
              <Divider />
              <Fallback width={140} height={32} />
              <Fallback width={120} height={14} />
            </VStack>
          </Box>
          <Box background="bgLine" style={{ width: 1, alignSelf: 'stretch' }} />
          <Box paddingY={2} style={{ flex: 1, paddingInline: 'var(--space-3)' }}>
            <VStack gap={1.5}>
              <Fallback width={120} height={16} />
              <Divider />
              <Fallback width={140} height={32} />
              <Fallback width={100} height={14} />
            </VStack>
          </Box>
        </HStack>
      </Card>
    )
  }

  const formattedBalance = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(totalBalance)

  const formattedSpending = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(monthlySpending)

  return (
    <Card size="large" style={{ width: '100%' }}>
      <HStack alignItems="stretch" style={{ width: '100%' }}>
        {/* Total Balance */}
        <Box paddingY={2} style={{ flex: 1, paddingInline: 'var(--space-3)' }}>
          <VStack gap={1}>
            <HStack justifyContent="space-between" alignItems="center">
              <HStack gap={0.5} alignItems="center">
                <TextLabel2 color="fgMuted">Total Balance</TextLabel2>
                <IconButton
                  name={isBalanceVisible ? "hiddenEye" : "eye"}
                  variant="foregroundMuted"
                  compact
                  transparent
                  onClick={() => setIsBalanceVisible(!isBalanceVisible)}
                  accessibilityLabel={isBalanceVisible ? "Hide balance" : "Show balance"}
                />
              </HStack>
              <Icon name="wallet" size="s" color="fgMuted" />
            </HStack>
            <Divider />
            <TextTitle1>
              {isBalanceVisible ? formattedBalance : "••••••"}
            </TextTitle1>
            <TextCaption color="fgMuted">
              Across {accountsData?.accounts.length || 0} accounts
            </TextCaption>
          </VStack>
        </Box>

        <Box background="bgLine" style={{ width: 1, alignSelf: 'stretch' }} />

        {/* Monthly Spending */}
        <Box paddingY={2} style={{ flex: 1, paddingInline: 'var(--space-3)', marginLeft: 0 }}>
          <VStack gap={1}>
            <HStack justifyContent="space-between" alignItems="center">
              <HStack gap={0.5} alignItems="center">
                <TextLabel2 color="fgMuted">Monthly Spending</TextLabel2>
                <IconButton
                  name={isSpendingVisible ? "hiddenEye" : "eye"}
                  variant="foregroundMuted"
                  compact
                  transparent
                  onClick={() => setIsSpendingVisible(!isSpendingVisible)}
                  accessibilityLabel={isSpendingVisible ? "Hide spending" : "Show spending"}
                />
              </HStack>
              <Icon name="diagonalDownArrow" size="s" color="fgMuted" />
            </HStack>
            <Divider />
            <TextTitle1>
              {isSpendingVisible ? formattedSpending : "••••••"}
            </TextTitle1>
            <TextCaption color="fgMuted">
              {monthlySpending === 0 ? "No spending data yet" : "This month"}
            </TextCaption>
          </VStack>
        </Box>
      </HStack>
    </Card>
  )
}
