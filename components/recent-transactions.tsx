"use client"

import { useAccounts } from "@/hooks/use-accounts"
import { useTransactions } from "@/hooks/use-transactions"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, ArrowUpRight } from "lucide-react"
import { format } from "date-fns"
import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Eye, EyeOff } from "lucide-react"

export function RecentTransactions() {
  const { data: accountsData, isLoading: loadingAccounts } = useAccounts()
  const firstAccountId = accountsData?.accounts?.[0]?.id
  const { data, isLoading: loadingTransactions, isError } = useTransactions(firstAccountId || null)
  const [isVisible, setIsVisible] = useState(false)

  const isLoading = loadingAccounts || loadingTransactions

  if (loadingAccounts) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Loading your latest transactions...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!firstAccountId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Your latest transactions will appear here</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Connect an account to see transactions</p>
        </CardContent>
      </Card>
    )
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Loading your latest transactions...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Unable to load transactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">Failed to load transactions</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const recentTransactions = data?.transactions?.slice(0, 5) || []

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Your latest activity</CardDescription>
          </div>
          <Link href={`/transactions/${firstAccountId}`}>
            <Button variant="ghost" size="sm" className="gap-2">
              View All
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {recentTransactions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions found</p>
        ) : (
          <div className="space-y-4">
            {recentTransactions.map((transaction) => {
              const amount = parseFloat(transaction.amount)
              const formattedAmount = new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
              }).format(Math.abs(amount))

              return (
                <div key={transaction.id} className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{transaction.description}</p>
                      {transaction.details.category && (
                        <Badge variant="outline" className="text-xs">
                          {transaction.details.category}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(transaction.date), "MMM dd, yyyy")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-semibold min-w-[100px] text-right ${
                        amount < 0 ? "text-destructive" : "text-green-600"
                      }`}
                    >
                      {isVisible ? (
                        <>
                          {amount < 0 ? "-" : "+"}
                          {formattedAmount}
                        </>
                      ) : (
                        <span className="tracking-wider">••••••</span>
                      )}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsVisible(!isVisible)}
                      className="h-8 w-8 p-0"
                    >
                      {isVisible ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
