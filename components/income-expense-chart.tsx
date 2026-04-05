"use client"

import * as React from "react"
import { useAccounts } from "@/hooks/use-accounts"
import { Card } from '@coinbase/cds-web/cards'
import { VStack, Box, HStack } from '@coinbase/cds-web/layout'
import { Text } from '@coinbase/cds-web/typography/Text'
import { Icon } from '@coinbase/cds-web/icons'
import { Fallback } from '@coinbase/cds-web/layout/Fallback'
import { Checkbox } from '@coinbase/cds-web/controls/Checkbox'
import { Divider } from '@coinbase/cds-web/layout/Divider'
import { Dropdown } from '@coinbase/cds-web/dropdown/Dropdown'
import { Button } from '@coinbase/cds-web/buttons/Button'
import { RollingNumber } from '@coinbase/cds-web/numbers/RollingNumber'
import { LineChart, Scrubber, PeriodSelector } from '@coinbase/cds-web-visualization'

type Period = '7d' | '30d' | '90d'

type Tab = {
  id: Period
  label: string
}

export function IncomeExpenseChart() {
  const { data: accountsData, isLoading } = useAccounts()

  const tabs: Tab[] = React.useMemo(() => [
    { id: '7d', label: '7D' },
    { id: '30d', label: '30D' },
    { id: '90d', label: '90D' },
  ], [])

  const [activeTab, setActiveTab] = React.useState<Tab>(tabs[2]) // Default to 90D
  const [mounted, setMounted] = React.useState(false)
  const [selectedCardIds, setSelectedCardIds] = React.useState<string[]>([])
  const [scrubIndex, setScrubIndex] = React.useState<number | undefined>()

  // Track component mount to avoid hydration mismatch
  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Get credit cards for the filter (memoized to maintain stable reference)
  const creditCards = React.useMemo(() =>
    accountsData?.accounts.filter(acc => acc.type === "credit") || [],
    [accountsData?.accounts]
  )

  // Initialize selected cards when credit cards are loaded
  React.useEffect(() => {
    if (creditCards.length > 0 && selectedCardIds.length === 0) {
      setSelectedCardIds(creditCards.map(card => card.id))
    }
  }, [creditCards, selectedCardIds.length])

  // Filter transactions by selected cards
  const transactions = React.useMemo(() => {
    const allTransactions = accountsData?.transactions || []
    if (selectedCardIds.length === 0 || selectedCardIds.length === creditCards.length) {
      // Show all if none selected or all selected
      return allTransactions
    }
    return allTransactions.filter(txn => selectedCardIds.includes(txn.account_id))
  }, [accountsData?.transactions, selectedCardIds, creditCards.length])

  // Aggregate transactions by card AND date for multi-line chart
  const chartDataByCard = React.useMemo(() => {
    if (transactions.length === 0) return {}

    // Group transactions by card, then by date
    const cardExpenses: Record<string, Record<string, number>> = {}

    transactions.forEach((txn) => {
      const amount = Math.abs(parseFloat(txn.amount))
      // Only count negative amounts as expenses (purchases)
      if (parseFloat(txn.amount) < 0) {
        const cardId = txn.account_id
        const date = txn.date

        if (!cardExpenses[cardId]) {
          cardExpenses[cardId] = {}
        }

        cardExpenses[cardId][date] = (cardExpenses[cardId][date] || 0) + amount
      }
    })

    // Convert to sorted arrays for each card
    const result: Record<string, Array<{ date: string; expense: number }>> = {}

    Object.entries(cardExpenses).forEach(([cardId, dailyExpenses]) => {
      result[cardId] = Object.entries(dailyExpenses)
        .map(([date, expense]) => ({
          date,
          expense: Math.round(expense * 100) / 100,
        }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    })

    return result
  }, [transactions])

  // Get all unique dates across all cards for consistent X-axis
  const allDates = React.useMemo(() => {
    const dates = new Set<string>()
    Object.values(chartDataByCard).forEach(cardData => {
      cardData.forEach(item => dates.add(item.date))
    })
    return Array.from(dates).sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
  }, [chartDataByCard])

  // Filter data by time range for each card
  const filteredDataByCard = React.useMemo(() => {
    const now = new Date()
    let daysToSubtract = 90
    if (activeTab.id === "30d") {
      daysToSubtract = 30
    } else if (activeTab.id === "7d") {
      daysToSubtract = 7
    }
    const startDate = new Date(now)
    startDate.setDate(startDate.getDate() - daysToSubtract)

    const result: Record<string, Array<{ date: string; expense: number }>> = {}

    Object.entries(chartDataByCard).forEach(([cardId, cardData]) => {
      result[cardId] = cardData.filter((item) => {
        const date = new Date(item.date)
        return date >= startDate
      })
    })

    return result
  }, [chartDataByCard, activeTab.id])

  // Calculate total expenses across all cards
  const totalExpense = React.useMemo(() => {
    let total = 0
    Object.values(filteredDataByCard).forEach(cardData => {
      cardData.forEach(item => {
        total += item.expense
      })
    })
    return total
  }, [filteredDataByCard])

  // Calculate max value across all cards for Y-axis scaling
  const maxValue = React.useMemo(() => {
    let max = 0
    Object.values(filteredDataByCard).forEach(cardData => {
      cardData.forEach(item => {
        if (item.expense > max) max = item.expense
      })
    })
    return max
  }, [filteredDataByCard])

  // Get all filtered dates for X-axis
  const filteredDates = React.useMemo(() => {
    const dates = new Set<string>()
    Object.values(filteredDataByCard).forEach(cardData => {
      cardData.forEach(item => dates.add(item.date))
    })
    return Array.from(dates).sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
  }, [filteredDataByCard])

  // Generate color palette for cards
  const cardColors = React.useMemo(() => {
    const colors = [
      { stroke: 'rgb(var(--red50))', fill: 'rgb(var(--red50))', name: 'red' },
      { stroke: 'rgb(var(--blue50))', fill: 'rgb(var(--blue50))', name: 'blue' },
      { stroke: 'rgb(var(--green50))', fill: 'rgb(var(--green50))', name: 'green' },
      { stroke: 'rgb(var(--purple50))', fill: 'rgb(var(--purple50))', name: 'purple' },
      { stroke: 'rgb(var(--orange50))', fill: 'rgb(var(--orange50))', name: 'orange' },
      { stroke: 'rgb(var(--pink50))', fill: 'rgb(var(--pink50))', name: 'pink' },
    ]

    const result: Record<string, { stroke: string; fill: string; name: string }> = {}
    Object.keys(filteredDataByCard).forEach((cardId, index) => {
      result[cardId] = colors[index % colors.length]
    })

    return result
  }, [filteredDataByCard])

  // Get selected card names for subtitle (must be before conditional returns)
  const selectedCardNames = React.useMemo(() => {
    if (selectedCardIds.length === 0 || selectedCardIds.length === creditCards.length) {
      return "all credit cards"
    }
    if (selectedCardIds.length === 1) {
      const card = creditCards.find(c => c.id === selectedCardIds[0])
      return card?.name || "selected card"
    }
    return `${selectedCardIds.length} cards`
  }, [selectedCardIds, creditCards])

  // Prepare series data for CDS LineChart
  const lineChartSeries = React.useMemo(() => {
    return Object.entries(filteredDataByCard).map(([cardId, cardData]) => {
      const card = creditCards.find(c => c.id === cardId)
      const cardName = card ? `${card.institution.name} ${card.name}` : 'Unknown Card'
      const color = cardColors[cardId]

      // LineChart expects array of numbers aligned with xAxisData
      const data = filteredDates.map(date => {
        const dataPoint = cardData.find(d => d.date === date)
        return dataPoint ? dataPoint.expense : 0
      })

      return {
        id: cardId,
        data,
        color: color?.stroke || 'var(--color-accentBoldBlue)',
        label: cardName,
      }
    })
  }, [filteredDataByCard, filteredDates, creditCards, cardColors])

  // Calculate current displayed expense (either scrubbed or latest)
  const currentDisplayExpense = React.useMemo(() => {
    if (scrubIndex === undefined) {
      return totalExpense
    }

    // Calculate total expense at the scrubbed index
    let totalAtIndex = 0
    lineChartSeries.forEach(series => {
      if (series.data[scrubIndex] !== undefined) {
        totalAtIndex += series.data[scrubIndex]
      }
    })
    return totalAtIndex
  }, [scrubIndex, totalExpense, lineChartSeries])

  // X-axis data (formatted dates)
  const xAxisData = React.useMemo(() => {
    return filteredDates.map(dateStr => {
      const date = new Date(dateStr)
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    })
  }, [filteredDates])

  // Number formatter for Y-axis
  const numberFormatter = React.useCallback(
    (value: number) => new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(value),
    []
  )

  // Scrubber accessibility label
  const getScrubberAccessibilityLabel = React.useCallback(
    (index: number) => {
      const date = filteredDates[index]
      if (!date) return ''
      const formattedDate = new Date(date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
      const labels = lineChartSeries.map(series => {
        const value = series.data[index] || 0
        return `${series.label}: $${value.toFixed(2)}`
      }).join(', ')
      return `${formattedDate} - ${labels}`
    },
    [filteredDates, lineChartSeries]
  )


  // Don't render on server to avoid hydration mismatch
  if (!mounted) {
    return null
  }

  // Show loading state
  if (isLoading) {
    return (
      <Card size="large" style={{ width: '100%' }}>
        <Box padding={4}>
          <VStack gap={3} width="100%">
            <HStack justifyContent="space-between" alignItems="flex-start" width="100%">
              <VStack gap={0.5} style={{ flex: 1 }}>
                <Fallback width={200} height={24} />
                <Fallback width={250} height={16} />
              </VStack>
              <Fallback width={160} height={36} />
            </HStack>
            {/* Chart skeleton */}
            <Box paddingTop={2} width="100%">
              <Box
                style={{
                  width: '100%',
                  height: '250px',
                  position: 'relative',
                }}
              >
                <Fallback width="100%" height="100%" shape="rectangle" />
              </Box>
            </Box>
          </VStack>
        </Box>
      </Card>
    )
  }

  // Show empty state when no credit cards
  if (creditCards.length === 0) {
    return (
      <Card size="large" style={{ width: '100%' }}>
        <Box padding={4}>
          <VStack gap={6} width="100%" alignItems="center" paddingY={8}>
            <Icon name="wallet" size="l" color="fgMuted" />
            <VStack gap={1} alignItems="center">
              <Text font="title2">No Accounts Found</Text>
              <Text font="body" color="fgMuted" textAlign="center">
                Connect your accounts via Teller to start tracking your finances
              </Text>
            </VStack>
            <Button
              as="a"
              href="/enroll"
              variant="primary"
              startIcon="externalLink"
            >
              Connect Account
            </Button>
          </VStack>
        </Box>
      </Card>
    )
  }

  // Show empty state when no transactions
  if (Object.keys(filteredDataByCard).length === 0 || filteredDates.length === 0) {
    return (
      <Card size="large" style={{ width: '100%' }}>
        <Box padding={4}>
          <VStack gap={3} width="100%">
            <VStack gap={0.5}>
              <Text font="title3">Credit Card Expenses</Text>
              <Text font="label2" color="fgMuted">No expense data available yet</Text>
            </VStack>
            <VStack gap={2} alignItems="center" paddingY={6}>
              <Icon name="chartLine" size="l" color="fgMuted" />
              <Text font="label2" color="fgMuted">
                No transaction data available
              </Text>
            </VStack>
          </VStack>
        </Box>
      </Card>
    )
  }

  // Toggle card selection
  const toggleCard = (cardId: string) => {
    setSelectedCardIds(prev => {
      if (prev.includes(cardId)) {
        return prev.filter(id => id !== cardId)
      } else {
        return [...prev, cardId]
      }
    })
  }

  const toggleAllCards = () => {
    if (selectedCardIds.length === creditCards.length) {
      setSelectedCardIds([])
    } else {
      setSelectedCardIds(creditCards.map(card => card.id))
    }
  }

  return (
    <Card size="large" style={{ width: '100%' }}>
      <Box padding={4}>
        <VStack gap={3} width="100%">
          {/* Header with title and amount */}
          <VStack gap={0.5}>
            <Text font="label1" color="fgMuted">Credit Card Expenses</Text>
            <RollingNumber
              format={{ style: 'currency', currency: 'USD' }}
              font="display3"
              value={currentDisplayExpense}
            />
            <Text font="label2" color="fgMuted">
              {selectedCardNames}
            </Text>
          </VStack>

          {/* Filters Row */}
          <HStack gap={2} justifyContent="space-between" width="100%">
            {/* Card Multiselect */}
            <Dropdown
              disableCloseOnOptionChange
              minWidth={200}
              content={
                <VStack gap={1}>
                  {/* Select All */}
                  <HStack gap={2} alignItems="center" paddingX={2} paddingY={1.5}>
                    <Checkbox
                      checked={selectedCardIds.length === creditCards.length && selectedCardIds.length > 0}
                      indeterminate={selectedCardIds.length > 0 && selectedCardIds.length < creditCards.length}
                      onChange={toggleAllCards}
                    />
                    <Text font="label2" onClick={toggleAllCards} style={{ cursor: 'pointer', flex: 1 }}>
                      All Cards
                    </Text>
                  </HStack>

                  <Divider />

                  {/* Individual Cards */}
                  {creditCards.map((card) => (
                    <HStack key={card.id} gap={2} alignItems="center" paddingX={2} paddingY={1.5}>
                      <Checkbox
                        checked={selectedCardIds.includes(card.id)}
                        onChange={() => toggleCard(card.id)}
                      />
                      <Text
                        font="label2"
                        onClick={() => toggleCard(card.id)}
                        style={{ cursor: 'pointer', flex: 1 }}
                      >
                        {card.institution.name} {card.name}
                      </Text>
                    </HStack>
                  ))}
                </VStack>
              }
            >
              <Button variant="secondary" compact endIcon="caretDown">
                {selectedCardIds.length === creditCards.length && selectedCardIds.length > 0
                  ? "All Cards"
                  : selectedCardIds.length === 0
                  ? "Select Cards"
                  : `${selectedCardIds.length} ${selectedCardIds.length === 1 ? 'Card' : 'Cards'}`
                }
              </Button>
            </Dropdown>

            {/* Time Range Selector */}
            <PeriodSelector
              tabs={tabs}
              activeTab={activeTab}
              onChange={(tab) => tab && setActiveTab(tab as Tab)}
              width="fit-content"
            />
          </HStack>

          {/* CDS LineChart with Multiple Series */}
          <Box paddingTop={2} style={{ width: '100%' }}>
            <LineChart
              enableScrubbing
              showArea
              showXAxis
              showYAxis
              accessibilityLabel="Credit card expenses over time"
              height={{ base: 200, tablet: 225, desktop: 250 }}
              onScrubberPositionChange={setScrubIndex}
              series={lineChartSeries}
              xAxis={{ data: xAxisData }}
              yAxis={{
                showGrid: true,
                tickLabelFormatter: numberFormatter,
              }}
            >
              <Scrubber accessibilityLabel={getScrubberAccessibilityLabel} />
            </LineChart>
          </Box>
        </VStack>
      </Box>
    </Card>
  )
}
