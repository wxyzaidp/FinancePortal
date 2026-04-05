// Server-side environment configuration
// IMPORTANT: This file should only be imported in server components or API routes

export const config = {
  teller: {
    accessToken: process.env.TELLER_ACCESS_TOKEN || "",
    apiUrl: process.env.TELLER_API_URL || "https://api.teller.io",
    certPath: process.env.TELLER_CERT_PATH || "",
    keyPath: process.env.TELLER_KEY_PATH || "",
    environment: process.env.TELLER_ENVIRONMENT || "production",
  },
  splitwise: {
    consumerKey: process.env.SPLITWISE_CONSUMER_KEY || "",
    consumerSecret: process.env.SPLITWISE_CONSUMER_SECRET || "",
    accessToken: process.env.SPLITWISE_ACCESS_TOKEN || "",
    userId: process.env.SPLITWISE_USER_ID || "",
    partnerUserId: process.env.SPLITWISE_PARTNER_USER_ID || "",
    groupId: process.env.SPLITWISE_GROUP_ID || "",
  },
} as const

// Validation helper
export function validateConfig() {
  const missing: string[] = []

  if (!config.splitwise.consumerKey) missing.push("SPLITWISE_CONSUMER_KEY")
  if (!config.splitwise.consumerSecret) missing.push("SPLITWISE_CONSUMER_SECRET")

  if (missing.length > 0) {
    console.warn(
      `⚠️  Missing Splitwise environment variables: ${missing.join(", ")}\n` +
      `   Please add your OAuth credentials from https://secure.splitwise.com/oauth_clients to .env.local`
    )
    return false
  }

  return true
}
