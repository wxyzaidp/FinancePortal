# Quick Start Guide

## Opening the Project

1. **Navigate to the project folder:**
   ```
   /Users/wyxzaid/Desktop/Cursor/Project/Finance Tracker/AppleCardSync/
   ```

2. **Double-click on:**
   ```
   AppleCardSync.xcodeproj
   ```

   This will open the project in Xcode.

## Before Building

### 1. Select Your Team
- In Xcode, select the project in the Navigator (top item)
- Select the "AppleCardSync" target
- Go to "Signing & Capabilities" tab
- Under "Signing", select your Team from the dropdown

### 2. Update Server URL
- Open `ContentView.swift`
- Find line ~13: `private let serverURL = "http://localhost:3000"`
- Update to your computer's IP address:
  ```swift
  private let serverURL = "http://192.168.1.XXX:3000"
  ```

  To find your IP:
  - Mac: System Settings → Network → Details → TCP/IP
  - Look for "IPv4 Address"

### 3. Optional: Set API Key
- If you configured `APPLECARD_API_KEY` in your Next.js `.env.local`
- Open `ContentView.swift`
- Find line ~15: `private let apiKey = ""`
- Add your key: `private let apiKey = "your-key-here"`

## Building and Running

1. **Connect your iPhone or iPad** via USB
2. **Trust your computer** on the device (if prompted)
3. **Select your device** from the scheme dropdown (top center of Xcode)
4. **Click the Play button** (⌘R) or Product → Run

The app will build and install on your device!

## First Sync

1. Open the app on your device
2. Tap "Sync Apple Card"
3. Grant permission when prompted
4. Wait for sync to complete
5. Open http://localhost:3000 (or your server URL) to see your Apple Card data!

## Troubleshooting

### "Signing for AppleCardSync requires a development team"
- Go to Signing & Capabilities → select your Team

### "No devices found"
- Make sure your device is connected via USB
- Try unplugging and reconnecting
- Check that you trust your computer on the device

### "Build Failed"
- Clean build: Product → Clean Build Folder (⇧⌘K)
- Restart Xcode
- Make sure you're running macOS Ventura or later

### "Cannot connect to server"
- Make sure Next.js is running: `npm run dev`
- Device and computer must be on same WiFi
- Use computer's IP address, not "localhost"
- Check firewall settings

## Project Structure

```
AppleCardSync/
├── AppleCardSync.xcodeproj/     ← Open this in Xcode
│   ├── project.pbxproj
│   └── xcshareddata/
│       └── xcschemes/
└── AppleCardSync/               ← Source code
    ├── AppleCardSyncApp.swift   ← App entry point
    ├── ContentView.swift        ← Main UI
    ├── FinanceKitManager.swift  ← FinanceKit integration
    ├── DataTransformer.swift    ← Data transformation
    ├── APIService.swift         ← Server communication
    ├── Info.plist              ← App configuration
    ├── AppleCardSync.entitlements ← FinanceKit capability
    └── Assets.xcassets/         ← App icon & colors
```

## Next Steps

For detailed setup instructions, see:
- `README.md` - iOS app documentation
- `../APPLECARD_SETUP.md` - Complete integration guide

## Need Help?

- Check Xcode console for error messages
- Verify your Next.js server is running
- Ensure you're using iOS 17.4 or later
- FinanceKit requires a real device (not Simulator)
- FinanceKit is US-only

---

**Ready to sync!** 🚀

Just open `AppleCardSync.xcodeproj`, select your team, and run!
