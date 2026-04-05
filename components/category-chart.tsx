"use client"

import * as React from "react"
import { useAccounts } from "@/hooks/use-accounts"
import { Card } from '@coinbase/cds-web/cards'
import { VStack, Box, HStack } from '@coinbase/cds-web/layout'
import { Text } from '@coinbase/cds-web/typography/Text'
import { Icon } from '@coinbase/cds-web/icons'
import { Fallback } from '@coinbase/cds-web/layout/Fallback'

const CATEGORY_COLORS = [
  "var(--color-accentBoldBlue)",
  "var(--color-accentBoldPurple)",
  "var(--color-accentBoldGreen)",
  "var(--color-accentBoldYellow)",
  "var(--color-accentBoldOrange)",
  "var(--color-accentBoldRed)",
  "var(--color-accentBoldPink)",
  "var(--color-fgPrimary)",
]

export function CategoryChart() {
  const { data: accountsData, isLoading } = useAccounts()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Aggregate transactions by category
  const chartData = React.useMemo(() => {
    const transactions = accountsData?.transactions || []
    if (transactions.length === 0) return []

    // Aggregate by category
    const categorySpending: Record<string, number> = {}

    transactions.forEach(txn => {
      const amount = parseFloat(txn.amount)
      // Only count expenses (negative amounts)
      if (amount < 0) {
        const category = txn.details?.category || 'Uncategorized'
        categorySpending[category] = (categorySpending[category] || 0) + Math.abs(amount)
      }
    })

    // Convert to array and sort by amount (descending)
    return Object.entries(categorySpending)
      .map(([category, amount], index) => ({
        category,
        amount,
        color: CATEGORY_COLORS[index % CATEGORY_COLORS.length]
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8) // Show top 8 categories
  }, [accountsData?.transactions])

  const totalSpending = React.useMemo(() => {
    return chartData.reduce((acc, curr) => acc + curr.amount, 0)
  }, [chartData])

  const maxAmount = React.useMemo(() => {
    if (chartData.length === 0) return 0
    return Math.max(...chartData.map(d => d.amount))
  }, [chartData])

  // Don't render on server to avoid hydration mismatch
  if (!mounted) {
    return null
  }

  // Show loading state
  if (isLoading) {
    return (
      <Card size="large">
        <Box padding={4}>
          <VStack gap={3}>
            <VStack gap={0.5}>
              <Fallback width={200} height={24} />
              <Fallback width={180} height={16} />
            </VStack>
            {/* Category bars skeleton */}
            <VStack gap={2} paddingTop={2}>
              {[85, 65, 45, 38, 55].map((width, i) => (
                <VStack key={i} gap={1}>
                  <HStack justifyContent="space-between" alignItems="center" width="100%">
                    <Fallback width={120} height={16} />
                    <Fallback width={60} height={16} />
                  </HStack>
                  <Fallback width={`${width}%`} height={8} />
                </VStack>
              ))}
            </VStack>
            {/* Total skeleton */}
            <Box paddingTop={2} borderedTop borderColor="bgLine">
              <HStack justifyContent="space-between" alignItems="center">
                <Fallback width={50} height={20} />
                <Fallback width={80} height={20} />
              </HStack>
            </Box>
          </VStack>
        </Box>
      </Card>
    )
  }

  // Show empty state when no accounts
  if (!accountsData?.accounts || accountsData.accounts.length === 0) {
    return (
      <Card size="large">
        <Box padding={4}>
          <VStack gap={3}>
            <VStack gap={0.5}>
              <Text font="title3">Spending by Category</Text>
              <Text font="label2" color="fgMuted">Connect accounts to view spending breakdown</Text>
            </VStack>
            <VStack gap={2} alignItems="center" paddingY={6}>
              <Icon name="chartPie" size="l" color="fgMuted" />
              <Text font="label2" color="fgMuted">
                No category data available
              </Text>
            </VStack>
          </VStack>
        </Box>
      </Card>
    )
  }

  return (
    <Card size="large" style={{ width: '100%', height: '100%' }}>
      <Box padding={4} height="100%">
        <VStack gap={3} height="100%" justifyContent="space-between">
          <VStack gap={0.5}>
            <Text font="title3">Spending by Category</Text>
            <Text font="label2" color="fgMuted">Breakdown of your expenses</Text>
          </VStack>

          {/* Category List with Bars */}
          <VStack gap={2} paddingTop={2} flexGrow={1}>
            {chartData.map((item, index) => {
              const widthPercent = (item.amount / maxAmount) * 100
              return (
                <VStack key={index} gap={1}>
                  <HStack justifyContent="space-between" alignItems="center">
                    <Text font="label2">{item.category}</Text>
                    <Text font="label2" color="fgMuted">
                      ${item.amount.toLocaleString()}
                    </Text>
                  </HStack>
                  <Box
                    style={{
                      width: `${widthPercent}%`,
                      height: '8px',
                      minWidth: '20px'
                    }}
                    dangerouslySetBackground={item.color}
                    borderRadius={100}
                  />
                </VStack>
              )
            })}
          </VStack>

          {/* Total */}
          <Box paddingTop={2} borderedTop borderColor="bgLine">
            <HStack justifyContent="space-between" alignItems="center">
              <Text font="headline">Total</Text>
              <Text font="headline">
                ${totalSpending.toLocaleString()}
              </Text>
            </HStack>
          </Box>
        </VStack>
      </Box>
    </Card>
  )
}
