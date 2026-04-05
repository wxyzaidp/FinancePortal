import { NextRequest, NextResponse } from "next/server"
import { config } from "@/lib/config"
import https from "https"
import fs from "fs"
import path from "path"

export const dynamic = "force-dynamic"

// Helper function to make requests to Teller API with certificate support
async function makeTellerRequest(url: string, accessToken: string): Promise<any> {
  const basicAuth = Buffer.from(`${accessToken}:`).toString("base64")

  // Check if we need to use certificates (development or production mode)
  const needsCerts = config.teller.environment !== "sandbox"

  if (needsCerts && config.teller.certPath && config.teller.keyPath) {
    // Use HTTPS with certificates for development/production
    const certPath = path.resolve(process.cwd(), config.teller.certPath)
    const keyPath = path.resolve(process.cwd(), config.teller.keyPath)

    const cert = fs.readFileSync(certPath, "utf8")
    const key = fs.readFileSync(keyPath, "utf8")

    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(url)
      const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || 443,
        path: parsedUrl.pathname + parsedUrl.search,
        method: "GET",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/json",
        },
        cert,
        key,
      }

      const req = https.request(options, (res) => {
        let data = ""
        res.on("data", (chunk) => {
          data += chunk
        })
        res.on("end", () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve(JSON.parse(data))
          } else {
            reject(new Error(`Teller API error: ${res.statusCode} ${data}`))
          }
        })
      })

      req.on("error", (error) => {
        reject(error)
      })

      req.end()
    })
  } else {
    // Use regular fetch for sandbox mode
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Teller API error: ${response.status} ${error}`)
    }

    return response.json()
  }
}

export async function GET(request: NextRequest) {
  // Get account ID from query params
  const searchParams = request.nextUrl.searchParams
  const accountId = searchParams.get("accountId")

  if (!accountId) {
    return NextResponse.json(
      { error: "Account ID is required" },
      { status: 400 }
    )
  }

  // Get access token from Authorization header
  const authHeader = request.headers.get("authorization")
  const accessToken = authHeader?.replace("Bearer ", "").trim()

  // If no token provided, return empty transactions array
  if (!accessToken) {
    console.log("No access token provided, returning empty transactions")
    return NextResponse.json({ transactions: [] })
  }

  try {
    console.log(`Fetching transactions for account ${accountId} from Teller API (${config.teller.environment} mode)`)

    // Call Teller API with certificate support
    const transactions = await makeTellerRequest(
      `${config.teller.apiUrl}/accounts/${accountId}/transactions`,
      accessToken
    )

    console.log(`Successfully fetched ${transactions.length} transactions`)
    return NextResponse.json({ transactions })
  } catch (error) {
    console.error("Error calling Teller API:", error)
    return NextResponse.json(
      { error: "Failed to fetch transactions from Teller", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
