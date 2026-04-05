"use client"

import * as React from "react"
import { useAccounts } from "@/hooks/use-accounts"
import { Card } from '@coinbase/cds-web/cards'
import { VStack, Box, HStack } from '@coinbase/cds-web/layout'
import { Text } from '@coinbase/cds-web/typography/Text'
import { Icon } from '@coinbase/cds-web/icons'
import { Fallback } from '@coinbase/cds-web/layout/Fallback'
import { BarChart } from '@coinbase/cds-web-visualization'

export function SpendingChart() {
  const { data: accountsData, isLoading } = useAccounts()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Aggregate transactions by date for the past 7 days
  const chartData = React.useMemo(() => {
    const transactions = accountsData?.transactions || []
    if (transactions.length === 0) return []

    // Get past 7 days
    const now = new Date()
    const past7Days: string[] = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(date.getDate() - i)
      past7Days.push(date.toISOString().split('T')[0])
    }

    // Aggregate spending by date
    const spendingByDate: Record<string, number> = {}
    past7Days.forEach(date => {
      spendingByDate[date] = 0
    })

    transactions.forEach(txn => {
      const amount = parseFloat(txn.amount)
      // Only count expenses (negative amounts)
      if (amount < 0 && spendingByDate[txn.date] !== undefined) {
        spendingByDate[txn.date] += Math.abs(amount)
      }
    })

    return past7Days.map(date => ({
      date,
      label: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
      spending: spendingByDate[date]
    }))
  }, [accountsData?.transactions])

  const seriesData = React.useMemo(() => {
    return [{
      id: 'spending',
      data: chartData.map(d => d.spending)
    }]
  }, [chartData])

  const xAxisData = React.useMemo(() => {
    return chartData.map(d => d.label)
  }, [chartData])

  const numberFormatter = React.useCallback((value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(value)
  }, [])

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
              <Fallback width={180} height={24} />
              <Fallback width={220} height={16} />
            </VStack>
            {/* Chart skeleton */}
            <Box paddingTop={2}>
              <HStack gap={1.5} alignItems="flex-end" justifyContent="space-between" style={{ height: '200px' }}>
                {[60, 80, 45, 90, 70, 55, 75].map((height, i) => (
                  <VStack key={i} gap={1} alignItems="center" style={{ flex: 1 }}>
                    <Fallback width="100%" height={`${height}%`} shape="square" />
                    <Fallback width={30} height={12} />
                  </VStack>
                ))}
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
              <Text font="title3">Spending Over Time</Text>
              <Text font="label2" color="fgMuted">Connect accounts to view your spending trends</Text>
            </VStack>
            <VStack gap={2} alignItems="center" paddingY={6}>
              <Icon name="chartBar" size="l" color="fgMuted" />
              <Text font="label2" color="fgMuted">
                No spending data available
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
        <VStack gap={3} height="100%">
          <VStack gap={0.5}>
            <Text font="title3">Spending Over Time</Text>
            <Text font="label2" color="fgMuted">Your spending for the past 7 days</Text>
          </VStack>

          {/* CDS Bar Chart */}
          <Box paddingTop={2} flexGrow={1}>
            <BarChart
              height={{ base: 200, tablet: 225, desktop: 250 }}
              series={seriesData}
              xAxis={{ data: xAxisData }}
              yAxis={{
                showGrid: true,
                tickLabelFormatter: numberFormatter,
              }}
              showXAxis
              showYAxis
              accessibilityLabel="Daily spending over the past 7 days"
            />
          </Box>
        </VStack>
      </Box>
    </Card>
  )
}
