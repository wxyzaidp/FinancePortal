import { NextResponse } from "next/server"
import { config } from "@/lib/config"
import https from "https"
import fs from "fs"
import path from "path"

export const dynamic = "force-dynamic"

function makeHttpsRequest(url: string, cert: Buffer, key: Buffer, accessToken?: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url)

    const headers: Record<string, string> = {
      'Accept': 'application/json',
    }

    // Add Basic Auth with access token if provided
    if (accessToken) {
      headers['Authorization'] = `Basic ${Buffer.from(accessToken + ':').toString('base64')}`
    }

    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || 443,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      cert: cert,
      key: key,
      headers: headers
    }

    const req = https.request(options, (res) => {
      let data = ''

      res.on('data', (chunk) => {
        data += chunk
      })

      res.on('end', () => {
        resolve({
          status: res.statusCode,
          statusText: res.statusMessage,
          body: data,
          parsed: data ? JSON.parse(data) : null
        })
      })
    })

    req.on('error', (error) => {
      reject(error)
    })

    req.end()
  })
}

export async function GET() {
  try {
    const certPath = path.join(process.cwd(), config.teller.certPath)
    const keyPath = path.join(process.cwd(), config.teller.keyPath)

    const cert = fs.readFileSync(certPath)
    const key = fs.readFileSync(keyPath)

    const result = await makeHttpsRequest(
      `${config.teller.apiUrl}/accounts`,
      cert,
      key,
      config.teller.accessToken
    )

    return NextResponse.json({
      ...result,
      hasAccessToken: !!config.teller.accessToken,
      accessTokenLength: config.teller.accessToken?.length || 0
    })
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Unknown error",
    })
  }
}
