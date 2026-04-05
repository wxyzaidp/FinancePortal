import { NextRequest, NextResponse } from "next/server"
import { config, validateConfig } from "@/lib/config"
import type { CreateExpenseRequest, CreateExpenseResponse } from "@/types/splitwise"
// @ts-expect-error - splitwise module lacks proper TypeScript definitions
import Splitwise from "splitwise"

export const dynamic = "force-dynamic"

// Initialize Splitwise SDK client
function getSplitwiseClient() {
  const clientConfig: any = {
    consumerKey: config.splitwise.consumerKey,
    consumerSecret: config.splitwise.consumerSecret,
  }

  // If we have an access token, use it to avoid re-authentication
  if (config.splitwise.accessToken) {
    clientConfig.accessToken = config.splitwise.accessToken
  }

  return Splitwise(clientConfig)
}

export async function POST(request: NextRequest) {
  try {
    // Validate environment variables
    if (!validateConfig()) {
      return NextResponse.json(
        { error: "Missing required environment variables. Check server logs." },
        { status: 500 }
      )
    }

    const body: CreateExpenseRequest = await request.json()

    // Validate required fields
    if (!body.cost || !body.description) {
      return NextResponse.json(
        { error: "Cost and description are required" },
        { status: 400 }
      )
    }

    if (!body.friend_id && !body.users && !body.participants) {
      return NextResponse.json(
        { error: "Either friend_id, users array, or participants array is required" },
        { status: 400 }
      )
    }

    // Initialize Splitwise client
    const sw = getSplitwiseClient()

    // Get current user to determine who paid
    const currentUser = await sw.getCurrentUser()
    const currentUserId = currentUser.id || currentUser.user?.id

    console.log("Current user:", currentUser)
    console.log("Current user ID:", currentUserId)

    if (!currentUserId) {
      console.error("Failed to get current user ID. Response:", currentUser)
      return NextResponse.json(
        { error: "Failed to get current user from Splitwise" },
        { status: 500 }
      )
    }

    // Prepare expense data for Splitwise SDK
    const expenseData: any = {
      cost: body.cost,
      description: body.description,
      currency_code: body.currency_code || "USD",
      date: body.date || new Date().toISOString().split("T")[0],
      split_equally: body.split_equally !== undefined ? body.split_equally : true,
    }

    // Add notes/details if provided
    if (body.details) {
      expenseData.details = body.details
    }

    // If friend_id is provided, create a 2-person split based on who paid
    if (body.friend_id) {
      // Work in cents to avoid floating-point errors
      const totalCents = Math.round(parseFloat(body.cost) * 100)
      const halfCents1 = Math.floor(totalCents / 2)  // First half rounded down
      const halfCents2 = totalCents - halfCents1     // Second half is the remainder
      const halfCost1Str = (halfCents1 / 100).toFixed(2)
      const halfCost2Str = (halfCents2 / 100).toFixed(2)

      console.log("NEW SPLIT LOGIC:", { totalCents, halfCents1, halfCents2, halfCost1Str, halfCost2Str })

      const paidBy = body.paid_by || "you"
      const splitType = body.split_type || "equal"

      if (splitType === "equal") {
        if (paidBy === "you") {
          // You paid everything, friend owes half
          expenseData.users = [
            {
              user_id: currentUserId,
              paid_share: body.cost,
              owed_share: halfCost1Str,
            },
            {
              user_id: body.friend_id,
              paid_share: "0.00",
              owed_share: halfCost2Str,
            },
          ]
        } else if (paidBy === "friend") {
          // Friend paid everything, you owe half
          expenseData.users = [
            {
              user_id: currentUserId,
              paid_share: "0.00",
              owed_share: halfCost1Str,
            },
            {
              user_id: body.friend_id,
              paid_share: body.cost,
              owed_share: halfCost2Str,
            },
          ]
        } else {
          // Split payment - you each paid half
          expenseData.users = [
            {
              user_id: currentUserId,
              paid_share: halfCost1Str,
              owed_share: halfCost1Str,
            },
            {
              user_id: body.friend_id,
              paid_share: halfCost2Str,
              owed_share: halfCost2Str,
            },
          ]
        }
      }
    } else if (body.users) {
      // Use custom users array if provided
      expenseData.users = body.users
    }

    // Add group_id if provided
    if (body.group_id) {
      expenseData.group_id = body.group_id
    }

    // Add receipt image if provided
    if (body.receipt_image) {
      // Extract base64 data (remove data:image/...;base64, prefix if present)
      const base64Data = body.receipt_image.includes(',')
        ? body.receipt_image.split(',')[1]
        : body.receipt_image

      expenseData.receipt = base64Data
    }

    console.log("Creating Splitwise expense:", {
      ...expenseData,
      users: expenseData.users?.map((u: any) => ({ user_id: u.user_id, paid: u.paid_share, owed: u.owed_share })),
      hasReceipt: !!body.receipt_image,
      hasDetails: !!body.details
    })

    // Create expense using SDK
    const result = await sw.createExpense(expenseData)

    console.log("Splitwise API response:", JSON.stringify(result, null, 2))

    // The SDK returns the expense data directly, wrap it in the expected format if needed
    const response = result.expenses ? result : { expenses: [result] }

    console.log("Formatted response:", JSON.stringify(response, null, 2))

    return NextResponse.json(response as CreateExpenseResponse)
  } catch (error: any) {
    console.error("Error creating Splitwise expense:", error)

    // Better error handling for SDK errors
    const errorMessage = error.message || "Internal server error"
    const statusCode = error.statusCode || 500

    return NextResponse.json(
      {
        error: "Failed to create expense in Splitwise",
        details: errorMessage
      },
      { status: statusCode }
    )
  }
}
