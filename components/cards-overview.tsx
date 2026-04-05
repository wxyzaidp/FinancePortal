"use client"

import { useAccounts } from "@/hooks/use-accounts"
import { useState, useEffect } from "react"
import Link from "next/link"
import type { TellerAccount } from "@/types/teller"
import { Card } from '@coinbase/cds-web/cards'
import { Button, IconButton } from '@coinbase/cds-web/buttons'
import { Icon } from '@coinbase/cds-web/icons'
import { Box, HStack, VStack, Divider } from '@coinbase/cds-web/layout'
import { Text } from '@coinbase/cds-web/typography/Text'
import { TextBody, TextCaption, TextLabel2 } from '@coinbase/cds-web/typography'
import { Tag } from '@coinbase/cds-web/tag/Tag'
import { ListCell } from '@coinbase/cds-web/cells/ListCell'
import { Fallback } from '@coinbase/cds-web/layout/Fallback'

function AccountListCell({ account }: { account: TellerAccount }) {
  const [isVisible, setIsVisible] = useState(false)
  const balance = parseFloat(account.balance?.available || account.balance?.ledger || "0")
  const formattedBalance = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: account.currency || "USD",
  }).format(Math.abs(balance))

  const isDisconnected = Boolean(account._disconnected)
  const href = isDisconnected ? "/enroll" : `/transactions/${account.id}`

  return (
    <ListCell
      spacingVariant="condensed"
      styles={{ mainContent: { paddingInline: 0 } }}
      titleNode={
        <Link
          href={href}
          style={{
            textDecoration: "none",
            color: "inherit",
            display: "block",
            minWidth: 0,
          }}
        >
          <VStack gap={0.25} alignItems="flex-start">
            <HStack gap={0.5} alignItems="center">
              <Text font="body">{account.name}</Text>
              {isDisconnected && (
                <Tag colorScheme="red" emphasis="high">Disconnected</Tag>
              )}
            </HStack>
            <Text
              as="div"
              color="fgMuted"
              display="block"
              font="label2"
              overflow="truncate"
            >
              {`${account.institution.name} · •••• ${account.last_four}`}
            </Text>
          </VStack>
        </Link>
      }
      end={
        <HStack alignItems="center" gap={0.5}>
          <TextBody>{isVisible ? formattedBalance : "••••••"}</TextBody>
          <IconButton
            type="button"
            name={isVisible ? "hiddenEye" : "eye"}
            variant="foregroundMuted"
            compact
            transparent
            onClick={() => setIsVisible((v) => !v)}
            accessibilityLabel={isVisible ? "Hide balance" : "Show balance"}
          />
        </HStack>
      }
      accessory="arrow"
    />
  )
}

function AccountSection({
  title,
  accounts,
  type,
}: {
  title: string
  accounts: TellerAccount[]
  type: "depository" | "credit"
}) {
  return (
    <Card size="large" style={{ width: '100%', paddingInline: 0 }}>
      <ListCell
        spacingVariant="condensed"
        styles={{ mainContent: { paddingInline: 0 } }}
        titleNode={<Text font="title3" as="h2" style={{ fontWeight: 700 }}>{title}</Text>}
        end={
          <Button as={Link} href="/enroll" variant="secondary" compact>
            Add {type === "credit" ? "Credit Card" : "Bank Account"}
          </Button>
        }
      />
      {accounts.map((account, i) => (
        <Box key={account.id}>
          {i > 0 && <Divider />}
          <AccountListCell account={account} />
        </Box>
      ))}
    </Card>
  )
}

export function CardsOverview() {
  const { data, isLoading, isError, error } = useAccounts()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Don't render on server to avoid hydration mismatch
  if (!mounted) {
    return null
  }

  if (isLoading) {
    return (
      <VStack gap={4} width="100%">
        <Card size="large" style={{ width: '100%', paddingInline: 0 }}>
          <Box padding={3}>
            <VStack gap={3}>
              <Fallback width={200} height={24} />
              <Divider />
              <HStack justifyContent="space-between" alignItems="center">
                <VStack gap={1}>
                  <Fallback width={150} height={20} />
                  <Fallback width={180} height={16} />
                </VStack>
                <Fallback width={80} height={20} />
              </HStack>
              <Divider />
              <HStack justifyContent="space-between" alignItems="center">
                <VStack gap={1}>
                  <Fallback width={160} height={20} />
                  <Fallback width={170} height={16} />
                </VStack>
                <Fallback width={80} height={20} />
              </HStack>
            </VStack>
          </Box>
        </Card>
      </VStack>
    )
  }

  if (isError) {
    return (
      <Card size="large">
        <Box paddingX={2} paddingY={2}>
          <HStack gap={1.5} alignItems="center">
            <Icon name="warning" size="m" color="fgNegative" />
            <VStack gap={0.25}>
              <TextLabel2 color="fgNegative">Failed to load accounts</TextLabel2>
              <TextCaption color="fgMuted">{error?.message}</TextCaption>
            </VStack>
          </HStack>
        </Box>
      </Card>
    )
  }

  if (!data?.accounts || data.accounts.length === 0) {
    return (
      <Card size="large">
        <Box paddingX={2} paddingY={4}>
          <VStack gap={2} alignItems="center">
            <Icon name="wallet" size="l" color="fgMuted" />
            <VStack gap={0.5} alignItems="center">
              <TextLabel2>No Accounts Found</TextLabel2>
              <TextCaption color="fgMuted">
                Connect your accounts via Teller to start tracking your finances
              </TextCaption>
            </VStack>
            <Button as={Link} href="/enroll" variant="primary" startIcon="externalLink">
              Connect Account
            </Button>
          </VStack>
        </Box>
      </Card>
    )
  }

  const bankAccounts = data.accounts.filter((a) => a.type === "depository")
  const creditCards = data.accounts.filter((a) => a.type === "credit")

  return (
    <VStack gap={4} width="100%" overflow="visible">
      {bankAccounts.length > 0 && (
        <AccountSection title="Bank Accounts" accounts={bankAccounts} type="depository" />
      )}
      {bankAccounts.length > 0 && creditCards.length > 0 && (
        <Divider style={{ width: '100vw', marginLeft: 'calc(-50vw + 50%)' }} />
      )}
      {creditCards.length > 0 && (
        <AccountSection title="Credit Cards" accounts={creditCards} type="credit" />
      )}
    </VStack>
  )
}
