# Apple Card Sync iOS App

This iOS app uses Apple's FinanceKit framework to sync your Apple Card transactions with your MyFinance Portal.

## Prerequisites

- Xcode 15.0 or later
- iOS 17.4 or later device (FinanceKit is not supported in Simulator for financial data)
- macOS Ventura or later
- Apple ID with Apple Card
- MyFinance Portal running locally or on a server

## Setup Instructions

### 1. Create a New Xcode Project

1. Open Xcode
2. File → New → Project
3. Choose "iOS" → "App"
4. Fill in:
   - Product Name: `AppleCardSync`
   - Team: Your development team
   - Organization Identifier: Your identifier (e.g., com.yourname)
   - Interface: SwiftUI
   - Language: Swift
5. Click "Create"

### 2. Add Swift Files

1. Delete the default `ContentView.swift` file Xcode created
2. Add all the Swift files from this directory to your Xcode project:
   - AppleCardSyncApp.swift
   - ContentView.swift
   - FinanceKitManager.swift
   - DataTransformer.swift
   - APIService.swift

To add files: Right-click on your project → Add Files → Select all .swift files

### 3. Configure FinanceKit Capability

1. In Xcode, select your project in the navigator
2. Select your app target
3. Go to "Signing & Capabilities" tab
4. Click "+ Capability"
5. Add "FinanceKit"
6. Make sure "Automatic Signing" is enabled and you're signed in with your Apple ID

### 4. Update Info.plist

1. Open Info.plist
2. Add a new key: `NSFinanceUsageDescription`
3. Set the value to: "We need access to your financial data to sync your Apple Card transactions with MyFinance Portal."

### 5. Configure Server URL

1. Open `ContentView.swift`
2. Update the `serverURL` constant:
   ```swift
   // For local development
   private let serverURL = "http://localhost:3000"

   // Or for your deployed server
   // private let serverURL = "https://your-server.com"
   ```

3. (Optional) If you set up an API key in your Next.js app:
   ```swift
   private let apiKey = "your-api-key-here"
   ```

### 6. Enable Network Access (For Localhost)

If connecting to localhost, add to Info.plist:
1. Key: `NSAppTransportSecurity` (Dictionary)
2. Add child: `NSAllowsLocalNetworking` (Boolean) = YES

For production servers with HTTPS, this is not needed.

### 7. Build and Run

1. Connect your iOS device (FinanceKit requires a real device)
2. Select your device in Xcode
3. Click "Build and Run" (⌘R)
4. The app will install on your device

### 8. Using the App

1. Open the app on your device
2. Click "Sync Apple Card"
3. Grant permission when prompted
4. The app will:
   - Fetch your Apple Card accounts
   - Fetch your recent transactions (last 90 days)
   - Transform the data to match Teller format
   - Send it to your MyFinance Portal
5. Open your MyFinance Portal in a browser to see your Apple Card data!

## Troubleshooting

### "FinanceKit is not available"
- Make sure you're running on iOS 17.4 or later
- FinanceKit only works on actual devices, not simulators
- FinanceKit is only available in the US

### "Authorization Denied"
- Make sure you have an Apple Card
- Check that you granted permission when prompted
- Try Settings → Privacy → FinanceKit and verify your app has access

### "Cannot connect to server"
- Verify your server URL is correct
- Make sure MyFinance Portal is running
- Check that your device is on the same network as your development machine (for localhost)
- For localhost, ensure NSAllowsLocalNetworking is set in Info.plist

### Build Errors
- Make sure all Swift files are added to your target (check Target Membership in File Inspector)
- Clean build folder: Product → Clean Build Folder (⇧⌘K)
- Make sure FinanceKit capability is added

## API Integration

The app sends data to: `POST /api/applecard/sync`

Request format:
```json
{
  "accounts": [
    {
      "id": "account-uuid",
      "displayName": "Apple Card",
      "accountType": "credit",
      "balance": -1234.56,
      "currency": "USD",
      "lastFour": "1234"
    }
  ],
  "transactions": [
    {
      "id": "transaction-uuid",
      "accountId": "account-uuid",
      "date": "2025-01-15T10:30:00Z",
      "merchantName": "Coffee Shop",
      "amount": -5.50,
      "currency": "USD",
      "category": "Food & Dining",
      "status": "posted"
    }
  ],
  "apiKey": "optional-api-key"
}
```

The Next.js API transforms this to Teller format and stores it.

## Notes

- The app syncs the last 90 days of transactions
- Data is stored locally and on your server
- Re-syncing will update existing data
- The app works offline after initial authorization
- Transaction amounts are negative for debits, positive for credits

## Support

For issues with:
- **FinanceKit**: Check Apple Developer Forums
- **MyFinance Portal**: Check your Next.js app logs
- **This app**: Check Xcode console for error messages
