// MOCK DATA EXAMPLE
// Rename this file to route.ts to use mock data instead of real Teller API

import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET() {
  // Mock credit card accounts
  const mockAccounts = [
    {
      id: "acc_mock_1",
      enrollment_id: "enr_mock_1",
      name: "Chase Sapphire Reserve",
      type: "credit",
      subtype: "credit_card",
      status: "open",
      last_four: "4242",
      currency: "USD",
      institution: {
        id: "chase",
        name: "Chase",
      },
      balance: {
        available: "5420.50",
        ledger: "5420.50",
      },
    },
    {
      id: "acc_mock_2",
      enrollment_id: "enr_mock_1",
      name: "American Express Gold",
      type: "credit",
      subtype: "credit_card",
      status: "open",
      last_four: "1005",
      currency: "USD",
      institution: {
        id: "amex",
        name: "American Express",
      },
      balance: {
        available: "3250.75",
        ledger: "3250.75",
      },
    },
    {
      id: "acc_mock_3",
      enrollment_id: "enr_mock_1",
      name: "Capital One Venture",
      type: "credit",
      subtype: "credit_card",
      status: "open",
      last_four: "9876",
      currency: "USD",
      institution: {
        id: "capitalone",
        name: "Capital One",
      },
      balance: {
        available: "8750.00",
        ledger: "8750.00",
      },
    },
  ]

  return NextResponse.json({ accounts: mockAccounts })
}
