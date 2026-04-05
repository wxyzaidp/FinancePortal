"use client"

import Link from "next/link"
import { CardsOverview } from "@/components/cards-overview"
import { StatsOverview } from "@/components/stats-overview"
import { IncomeExpenseChart } from "@/components/income-expense-chart"
import { useAccounts } from "@/hooks/use-accounts"
import { Button } from '@coinbase/cds-web/buttons'
import { NavigationBar, NavigationTitle } from '@coinbase/cds-web/navigation'
import { Icon } from '@coinbase/cds-web/icons'
import { Box, HStack, VStack, Divider } from '@coinbase/cds-web/layout'
import { Fallback } from '@coinbase/cds-web/layout/Fallback'
import { Text } from '@coinbase/cds-web/typography/Text'
import { SpotSquare } from '@coinbase/cds-web/illustrations/SpotSquare'
import { BalanceVisibilityProvider } from "@/contexts/balance-visibility-context"

function DashboardHeader() {
  return (
    <NavigationBar
      position="sticky"
      top={0}
      background="bgElevation1"
      style={{ borderBottom: '1px solid var(--bgLine)', zIndex: 50 }}
      start={
        <HStack gap={1} alignItems="center">
          <Icon name="wallet" size="l" />
          <NavigationTitle>MyFinance Portal</NavigationTitle>
        </HStack>
      }
    />
  )
}

function EmptyState() {
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="calc(100vh - 80px)"
      paddingY={8}
    >
      <VStack gap={6} alignItems="center" maxWidth={400}>
        <SpotSquare name="addCard" />
        <VStack gap={1} alignItems="center">
          <Text font="title2">No Accounts Found</Text>
          <Text font="body" color="fgMuted" textAlign="center">
            Connect your accounts via Teller to start tracking your finances
          </Text>
        </VStack>
        <Button
          as={Link}
          href="/enroll"
          variant="primary"
        >
          Connect Account
        </Button>
      </VStack>
    </Box>
  )
}

export default function DashboardPage() {
  return (
    <BalanceVisibilityProvider>
      <Box background="bg" minHeight="100vh" display="flex" flexDirection="column" width="100%">
        <DashboardHeader />

        <DashboardContent />
      </Box>
    </BalanceVisibilityProvider>
  )
}

function DashboardContent() {
  const { data: accountsData, isLoading } = useAccounts()

  // Show loading state
  if (isLoading) {
    return (
      <Box as="main" flexGrow={1} width="100%">
        <VStack gap={0} width="100%">
          <Box paddingY={4} paddingX={6} width="100%">
            <VStack gap={3}>
              <Fallback width={200} height={32} />
              <Fallback width="100%" height={120} />
            </VStack>
          </Box>
        </VStack>
      </Box>
    )
  }

  // Show empty state if no accounts
  if (!accountsData?.accounts || accountsData.accounts.length === 0) {
    return <EmptyState />
  }

  // Show dashboard with data
  return (
    <Box as="main" flexGrow={1} width="100%">
      <VStack gap={0} width="100%">
        {/* Stats Overview */}
        <Box paddingY={4} paddingX={6} display="flex" justifyContent="center" alignItems="center" width="100%">
          <StatsOverview />
        </Box>

        <Divider />

        {/* Accounts Section */}
        <Box paddingY={4} paddingX={6} width="100%">
          <CardsOverview />
        </Box>

        <Divider />

        {/* Income vs Expense Chart */}
        <Box paddingY={4} paddingX={6} width="100%">
          <IncomeExpenseChart />
        </Box>
      </VStack>
    </Box>
  )
}
