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

    console.log("Fetching Splitwise groups...")
    const groups = await sw.getGroups()

    console.log(`Successfully fetched ${groups.length} groups`)

    return NextResponse.json({ groups })
  } catch (error: any) {
    console.error("Error fetching Splitwise groups:", error)
    return NextResponse.json(
      { error: "Failed to fetch groups", details: error.message },
      { status: 500 }
    )
  }
}
