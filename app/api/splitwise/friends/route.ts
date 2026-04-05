import { NextResponse } from "next/server"
import { config } from "@/lib/config"
// @ts-expect-error - splitwise module lacks proper TypeScript definitions
import Splitwise from "splitwise"

export const dynamic = "force-dynamic"

// Initialize Splitwise SDK client
function getSplitwiseClient() {
  const clientConfig: any = {
    consumerKey: config.splitwise.consumerKey,
    consumerSecret: config.splitwise.consumerSecret,
  }

  if (config.splitwise.accessToken) {
    clientConfig.accessToken = config.splitwise.accessToken
  }

  return Splitwise(clientConfig)
}

export async function GET() {
  try {
    // Validate credentials
    if (!config.splitwise.consumerKey || !config.splitwise.consumerSecret) {
      return NextResponse.json(
        { error: "Splitwise credentials not configured" },
        { status: 500 }
      )
    }

    const sw = getSplitwiseClient()

    console.log("Fetching Splitwise friends...")
    const friends = await sw.getFriends()

    console.log(`Successfully fetched ${friends.length} friends`)

    return NextResponse.json({ friends })
  } catch (error: any) {
    console.error("Error fetching Splitwise friends:", error)
    return NextResponse.json(
      { error: "Failed to fetch friends", details: error.message },
      { status: 500 }
    )
  }
}
