"use client"

import { useMemo, useState } from "react"
import { useTransactions } from "@/hooks/use-transactions"
import { SplitwiseModal } from "@/components/splitwise-modal-v2"
import { Table } from "@coinbase/cds-web/tables/Table"
import { TableBody } from "@coinbase/cds-web/tables/TableBody"
import { TableCell } from "@coinbase/cds-web/tables/TableCell"
import { TableHeader } from "@coinbase/cds-web/tables/TableHeader"
import { TableRow } from "@coinbase/cds-web/tables/TableRow"
import { Button } from "@coinbase/cds-web/buttons/Button"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, Plus } from "lucide-react"
import { format, isWithinInterval } from "date-fns"
import type { TellerTransaction } from "@/types/teller"
import { Card, CardContent } from "@/components/ui/card"

interface TransactionsTableProps {
  accountId: string
  searchQuery: string
  dateRange: { from: Date | undefined; to: Date | undefined }
}

export function TransactionsTable({ accountId, searchQuery, dateRange }: TransactionsTableProps) {
  const { data, isLoading, isError, error } = useTransactions(accountId)
  const [selectedTransaction, setSelectedTransaction] = useState<TellerTransaction | null>(null)

  const filteredTransactions = useMemo(() => {
    if (!data?.transactions) return []

    return data.transactions
      .filter((transaction) => {
        // Search filter
        const matchesSearch = searchQuery
          ? transaction.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            transaction.details.counterparty?.name?.toLowerCase().includes(searchQuery.toLowerCase())
          : true

        // Date range filter
        const transactionDate = new Date(transaction.date)
        const matchesDateRange =
          dateRange.from && dateRange.to
            ? isWithinInterval(transactionDate, { start: dateRange.from, end: dateRange.to })
            : true

        return matchesSearch && matchesDateRange
      })
      .sort((a, b) => {
        // Sort by date descending (most recent first)
        return new Date(b.date).getTime() - new Date(a.date).getTime()
      })
  }, [data?.transactions, searchQuery, dateRange])

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <p>Failed to load transactions: {error?.message}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data?.transactions || data.transactions.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          <p>No transactions found for this account.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Table
        variant="ruled"
        bordered
        accessibilityLabel="Transactions table"
        maxHeight={600}
      >
        <TableHeader sticky>
          <TableRow backgroundColor="bgAlternate">
            <TableCell as="th" title="Date" width="15%" />
            <TableCell as="th" title="Merchant" width="35%" />
            <TableCell as="th" title="Category" width="15%" />
            <TableCell as="th" title="Amount" alignItems="flex-end" width="15%" />
            <TableCell as="th" title="Actions" alignItems="flex-end" width="20%" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredTransactions.length === 0 ? (
            <TableRow>
              <TableCell
                title="No transactions match your filters."
                titleColor="fgMuted"
                alignItems="center"
                justifyContent="center"
              />
            </TableRow>
          ) : (
            filteredTransactions.map((transaction) => {
              const amount = parseFloat(transaction.amount)
              const formattedAmount = new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
              }).format(Math.abs(amount))

              return (
                <TableRow key={transaction.id}>
                  <TableCell
                    title={format(new Date(transaction.date), "MMM dd, yyyy")}
                  />
                  <TableCell
                    title={transaction.description}
                    subtitle={transaction.details.counterparty?.name}
                    overflow="wrap"
                  />
                  <TableCell
                    title={transaction.details.category || "-"}
                  />
                  <TableCell
                    title={`${amount < 0 ? "-" : "+"}${formattedAmount}`}
                    titleColor={amount < 0 ? "fgNegative" : "fgPositive"}
                    alignItems="flex-end"
                  />
                  <TableCell
                    direction="horizontal"
                    justifyContent="flex-end"
                  >
                    <Button
                      variant="primary"
                      transparent
                      color="fgPrimary"
                      onClick={() => setSelectedTransaction(transaction)}
                    >
                      Add to Splitwise
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>

      <SplitwiseModal
        transaction={selectedTransaction}
        open={!!selectedTransaction}
        onOpenChange={(open) => !open && setSelectedTransaction(null)}
      />
    </>
  )
}