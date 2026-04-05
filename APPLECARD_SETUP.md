# Apple Card Integration Setup Guide

This guide explains how to integrate your Apple Card with MyFinance Portal using the FinanceKit iOS app.

## Overview

The integration consists of two parts:
1. **iOS App**: Uses Apple's FinanceKit to access Apple Card data
2. **Next.js API**: Receives and stores the data for display in your dashboard

## Prerequisites

- **iOS Device**: iPhone or iPad running iOS 17.4 or later
- **Apple Card**: You must have an Apple Card
- **Xcode**: Version 15.0 or later
- **Development Machine**: macOS Ventura or later
- **MyFinance Portal**: Your Next.js app running locally or deployed

## Part 1: Set Up the iOS App

### 1. Create Xcode Project

1. Open Xcode
2. File → New → Project
3. Select "iOS" → "App"
4. Configure:
   - Product Name: `AppleCardSync`
   - Team: Select your Apple Developer team
   - Organization Identifier: Your reverse domain (e.g., `com.yourname`)
   - Interface: **SwiftUI**
   - Language: **Swift**
5. Save the project

### 2. Add Swift Files

1. In Xcode, delete the default `ContentView.swift`
2. In Finder, navigate to: `AppleCardSync/` directory in your project
3. Drag all `.swift` files into your Xcode project:
   - AppleCardSyncApp.swift
   - ContentView.swift
   - FinanceKitManager.swift
   - DataTransformer.swift
   - APIService.swift
4. When prompted, check "Copy items if needed" and ensure your target is selected

### 3. Enable FinanceKit

1. Select your project in the Navigator
2. Select the app target
3. Go to "Signing & Capabilities"
4. Click "+ Capability"
5. Search for and add "FinanceKit"
6. Ensure "Automatically manage signing" is enabled

### 4. Configure Info.plist

1. Open `Info.plist`
2. Add privacy description:
   - Key: `NSFinanceUsageDescription`
   - Type: String
   - Value: `We need access to your financial data to sync your Apple Card transactions with MyFinance Portal.`

### 5. Configure Server URL

1. Open `ContentView.swift` in Xcode
2. Find the `serverURL` constant (around line 13)
3. Update it:

```swift
// For local development (same WiFi network)
private let serverURL = "http://YOUR_COMPUTER_IP:3000"
// Example: http://192.168.1.100:3000

// For deployed server
// private let serverURL = "https://your-domain.com"
```

To find your computer's IP:
- Mac: System Settings → Network → Details → TCP/IP
- Look for "IPv4 Address"

### 6. Allow Local Networking (for localhost only)

If using localhost, add to `Info.plist`:
1. Add key: `NSAppTransportSecurity` (Dictionary)
2. Add child: `NSAllowsLocalNetworking` (Boolean) = YES

For HTTPS servers, skip this step.

### 7. Optional: Set API Key

If you configured `APPLECARD_API_KEY` in `.env.local`:

1. Open `ContentView.swift`
2. Find `private let apiKey = ""`
3. Update with your API key

## Part 2: Configure Next.js App

### 1. Environment Variables (Optional)

Add to `.env.local` if you want API key authentication:

```bash
APPLECARD_API_KEY=your-secret-key-here
```

### 2. Verify API Endpoints

The following endpoints should be available:
- `POST /api/applecard/sync` - Receives data from iOS app
- `GET /api/applecard/data` - Serves data to dashboard

Check by visiting: http://localhost:3000/api/applecard/sync

You should see:
```json
{
  "message": "Apple Card sync API is ready",
  "endpoint": "/api/applecard/sync",
  "method": "POST"
}
```

## Part 3: Run and Test

### 1. Start Next.js Server

```bash
npm run dev
```

Server should be running on http://localhost:3000

### 2. Build and Run iOS App

1. Connect your iPhone/iPad via USB
2. Trust your computer on the device if prompted
3. In Xcode, select your device from the scheme dropdown
4. Click Run (⌘R) or Product → Run
5. The app will build and install on your device

### 3. First Sync

1. Open the app on your device
2. Tap "Sync Apple Card"
3. Grant permission when prompted:
   - "Allow AppleCardSync to access your financial data?"
   - Tap "Allow"
4. The app will:
   - Fetch your Apple Card accounts
   - Fetch recent transactions (last 90 days)
   - Transform to Teller format
   - Send to your server
5. Success message should appear: "✓ Successfully synced X accounts and Y transactions!"

### 4. View in Dashboard

1. Open http://localhost:3000 in your browser
2. Refresh the page
3. You should see:
   - Apple Card appearing in your accounts list
   - Transactions in the transactions view
   - Apple Card labeled with institution name

## Data Flow

```
iPhone/iPad (FinanceKit)
    ↓
iOS App fetches transactions
    ↓
Transforms to Teller format
    ↓
POST /api/applecard/sync
    ↓
Stored in .applecard-data/
    ↓
Dashboard fetches via GET /api/applecard/data
    ↓
Displayed alongside Teller accounts
```

## Troubleshooting

### iOS App Issues

#### "FinanceKit is not available"
- Ensure iOS 17.4 or later
- Must use real device (not Simulator)
- FinanceKit only works in the US

#### "Authorization Denied"
- Check you have an Apple Card
- Settings → Privacy & Security → FinanceKit
- Verify app has permission

#### Build Errors
- Clean build: Product → Clean Build Folder (⇧⌘K)
- Verify all files are in target: Select file → File Inspector → Target Membership
- Ensure FinanceKit capability is added

### Connection Issues

#### "Cannot connect to server"
- Verify server URL is correct in ContentView.swift
- Check Next.js server is running
- For localhost:
  - Device and computer must be on same WiFi
  - Use computer's IP address, not "localhost"
  - Verify NSAllowsLocalNetworking in Info.plist
- Check firewall settings on your computer

#### "Request timed out"
- Restart Next.js server
- Try pinging your computer from iPhone: Safari → http://YOUR_IP:3000
- Check if port 3000 is accessible

### Dashboard Issues

#### "Apple Card not showing"
- Check browser console for errors
- Verify data was synced: Check `.applecard-data/` directory
- Try hard refresh: ⌘⇧R (Mac) or Ctrl+⇧+R (Windows)
- Check API endpoint: http://localhost:3000/api/applecard/data

#### "No transactions"
- Transactions are fetched for last 90 days only
- If you just got Apple Card, might not have many transactions
- Check console logs in iOS app for errors

## Re-syncing Data

To update your Apple Card data:
1. Open the iOS app
2. Tap "Sync Apple Card" again
3. Data will be updated

You can sync as often as you want. Each sync replaces the previous data.

## Data Storage

- **Development**: Data stored in `.applecard-data/` directory as JSON files
- **Production**: Consider migrating to a database (PostgreSQL, MongoDB, etc.)

The `.applecard-data/` directory is git-ignored for privacy.

## Security Notes

- FinanceKit data never leaves your device until you explicitly sync
- Transmission happens over your local network or HTTPS
- Data is stored on your server only
- No third-party servers involved
- Optional API key adds authentication layer

## Advanced Configuration

### Custom Categories

Edit `FinanceKitManager.swift` → `extractCategory()` to customize transaction categorization.

### Sync Frequency

The app syncs manually. To automate:
1. Add background refresh capability
2. Implement periodic sync in iOS app
3. Or create a shortcut with Shortcuts app

### Database Integration

To use a database instead of JSON files:

1. Update `/api/applecard/sync/route.ts` to write to your database
2. Update `/api/applecard/data/route.ts` to read from your database
3. Example with PostgreSQL:
   ```typescript
   // In sync route
   await db.query('INSERT INTO apple_transactions ...')

   // In data route
   const accounts = await db.query('SELECT * FROM apple_accounts')
   ```

## Next Steps

1. Set up automatic daily syncs
2. Migrate to production database
3. Add transaction categorization
4. Set up push notifications for large purchases
5. Create spending insights specific to Apple Card

## Support

- **FinanceKit Issues**: Apple Developer Forums
- **iOS App**: Check Xcode console for errors
- **Next.js API**: Check server terminal logs
- **Dashboard**: Check browser console

## Additional Resources

- [Apple FinanceKit Documentation](https://developer.apple.com/documentation/financekit)
- [WWDC24: Meet FinanceKit](https://developer.apple.com/videos/play/wwdc2024/2023/)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
