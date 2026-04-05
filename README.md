# MyFinance Portal

A modern, self-hosted finance dashboard for tracking credit card expenses with beautiful visualizations and multi-account support.

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Coinbase Design System](https://img.shields.io/badge/CDS-8.62-0052FF)

## Overview

MyFinance Portal is a privacy-first financial dashboard that connects multiple credit card accounts via Teller API and Apple Card CSV imports. It provides real-time transaction tracking, expense visualization, and optional Splitwise integration for shared expenses.

### Key Features

- 🏦 **Multi-Account Support** - Connect unlimited credit cards via Teller
- 🍎 **Apple Card Integration** - Import Apple Card transactions via CSV
- 💳 **Manual Card Management** - Add cards manually and import transactions later
- 📊 **Credit Card Expense Trends** - Interactive multi-line chart with period selection (7D, 30D, 90D)
- 🔍 **Card Filtering** - Toggle individual cards on/off to analyze specific spending patterns
- 💰 **Balance Visibility Toggle** - Hide/show sensitive balance information
- 🔄 **Auto Reconnection** - Cached account data for graceful disconnection handling
- 💸 **Splitwise Integration** - Create shared expenses directly from transactions
- 🌓 **Dark Mode** - Beautiful light and dark themes using Coinbase Design System
- 🔒 **Privacy First** - All data stored locally in browser, API keys server-side only
- ⚡ **Fast & Responsive** - Built with Next.js 16 and React Query

## Tech Stack

### Framework & Language
- **Framework**: Next.js 16 (App Router with Turbopack)
- **Language**: TypeScript 5
- **Runtime**: React 18

### UI & Design
- **Design System**: Coinbase Design System (CDS) v8.62
- **Visualization**: CDS Visualization Library v3.4
- **Charts**: LineChart, BarChart, PeriodSelector, Scrubber
- **Styling**: CSS Variables via CDS theming

### State & Data
- **Data Fetching**: TanStack React Query v5
- **State Management**: React Context (Balance Visibility)
- **Storage**: localStorage (enrollments, manual cards, cached accounts)

### APIs & Integrations
- **Banking**: Teller REST API (sandbox/production)
- **Expense Sharing**: Splitwise REST API
- **Apple Card**: CSV file parsing with Papaparse

### File Parsing
- **CSV**: Papaparse v5.5
- **OFX**: ofx-js v0.2 (for potential bank statement imports)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment Variables

Create a `.env.local` file in the root directory:

```bash
# Teller API Configuration
NEXT_PUBLIC_TELLER_APPLICATION_ID=your_teller_app_id
NEXT_PUBLIC_TELLER_ENVIRONMENT=sandbox  # or 'production'

# Splitwise API (Optional)
SPLITWISE_API_KEY=your_splitwise_api_key
SPLITWISE_USER_ID=your_user_id
SPLITWISE_PARTNER_USER_ID=partner_user_id
```

See [SETUP.md](./SETUP.md) for detailed setup instructions for each service.

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
Finance Tracker/
├── app/
│   ├── api/                          # API routes
│   │   ├── teller/
│   │   │   ├── accounts/            # Fetch Teller accounts
│   │   │   └── transactions/        # Fetch Teller transactions
│   │   ├── splitwise/
│   │   │   └── create-expense/      # Create Splitwise expense
│   │   └── applecard/
│   │       ├── data/                # Get Apple Card data
│   │       └── upload/              # Upload Apple Card CSV
│   ├── enroll/                      # Account connection page
│   │   └── page.tsx                 # Teller Connect integration
│   ├── transactions/                # Transaction viewing page
│   │   └── page.tsx
│   ├── layout.tsx                   # Root layout with providers
│   └── page.tsx                     # Main dashboard
├── components/
│   ├── cards-overview.tsx           # Credit card list with balances
│   ├── stats-overview.tsx           # Financial stats summary
│   ├── income-expense-chart.tsx     # Multi-line expense chart (main feature)
│   ├── transactions-table.tsx       # Filterable transaction table
│   ├── import-dialog.tsx            # CSV import for transactions
│   ├── manual-card-form.tsx         # Add/edit manual cards
│   └── ui/                          # Shared UI components
├── hooks/
│   ├── use-accounts.ts              # Fetch all accounts (Teller + Manual + Apple)
│   └── use-transactions.ts          # Fetch transactions for specific account
├── contexts/
│   └── balance-visibility-context.tsx  # Global balance show/hide state
├── types/
│   ├── teller.ts                    # Teller API TypeScript types
│   └── splitwise.d.ts               # Splitwise SDK types
├── lib/
│   ├── config.ts                    # Server-side configuration
│   └── utils.ts                     # Utility functions
└── .env.local.example               # Environment template
```

## How It Works

### Account Connection Flow

1. **Teller Enrollment**
   - User clicks "Connect Account" → Opens Teller Connect modal
   - User authenticates with their bank
   - Teller returns `accessToken` and `enrollmentId`
   - Stored in `localStorage` as `teller_enrollments` array
   - Supports multiple enrollments (multiple banks)

2. **Manual Cards**
   - User adds card manually with name and last 4 digits
   - Stored in `localStorage` as `manual_cards` array
   - Can import transactions later via CSV

3. **Apple Card**
   - User uploads Apple Card CSV export
   - Parsed with Papaparse and stored in memory
   - Served via `/api/applecard/data` endpoint
   - Automatically added to manual cards list

### Data Fetching Architecture

```typescript
// useAccounts Hook Flow
┌─────────────────────────────────────────────────────────────┐
│ 1. Load enrollments from localStorage                       │
│ 2. For each enrollment:                                     │
│    - Fetch /api/teller/accounts with accessToken           │
│    - If success: Return accounts + cache metadata          │
│    - If failure: Return cached account placeholders        │
│ 3. Load manual cards from localStorage                      │
│ 4. Fetch Apple Card data from /api/applecard/data          │
│ 5. Merge all accounts into single array                     │
│ 6. For credit cards: Fetch transactions to calculate       │
│    actual balance (sum of transactions)                     │
└─────────────────────────────────────────────────────────────┘
```

### Credit Card Expense Chart

The main visualization feature uses CDS LineChart with multiple series:

```typescript
// Chart Data Flow
┌──────────────────────────────────────────────────────────────┐
│ 1. Aggregate transactions by card AND date                  │
│ 2. Filter by selected time period (7d/30d/90d)              │
│ 3. Filter by selected cards (multi-select)                  │
│ 4. Generate unique dates across all filtered data           │
│ 5. Create one series per card with:                         │
│    - id: cardId                                              │
│    - data: array of daily expenses                          │
│    - color: assigned from color palette                     │
│    - label: "Institution Name"                              │
│ 6. Display with CDS LineChart component                     │
│    - X-axis: Dates (formatted)                              │
│    - Y-axis: Dollar amounts                                 │
│    - Scrubber: Interactive hover to see exact values        │
│    - RollingNumber: Animated total at top                   │
└──────────────────────────────────────────────────────────────┘
```

### Disconnection Handling

When a Teller enrollment fails (expired token, etc.):

1. API call to `/api/teller/accounts` returns error
2. Check for cached `knownAccounts` in localStorage enrollment
3. If cache exists: Show disconnected placeholders with correct account types
4. If no cache: Show generic disconnected account
5. Enrollment page shows "Reconnect" button
6. User clicks → Opens Teller Connect with `enrollment: enrollmentId` param
7. New token received → Updates localStorage → Clears health check cache

### Balance Calculation for Credit Cards

Credit card balances are calculated from transactions (not Teller's balance API):

```typescript
// Why? Teller's balance can be stale or inaccurate
calculatedBalance = transactions.reduce((sum, txn) => {
  return sum + parseFloat(txn.amount)  // Negative = charge, Positive = payment
}, 0)
```

This gives real-time accurate balances based on transaction history.

## Usage

### Connecting Accounts

1. Navigate to `/enroll` or click "Connect Account"
2. Choose connection method:
   - **Bank Connection**: Uses Teller Connect (secure OAuth flow)
   - **Manual Card**: Enter card details, import transactions later
3. For Teller: Follow bank authentication steps
4. Account appears in dashboard immediately

### Viewing Credit Card Expenses

1. Main dashboard shows "Credit Card Expenses" chart
2. **Card Filter**: Click dropdown to select/deselect specific cards
3. **Time Period**: Click 7D/30D/90D tabs to change date range
4. **Hover**: Move cursor over chart to see exact daily totals
5. **RollingNumber**: Watch animated total update as you scrub

### Importing Apple Card Transactions

1. Export transactions from Apple Wallet:
   - Open Wallet app → Card → Transactions → Export
2. Click "Import Transactions" on any manual card
3. Select "Apple Card CSV"
4. Choose file → Upload
5. Transactions appear in chart immediately

### Managing Enrollments

1. Go to `/enroll` page
2. Each enrollment shows:
   - **Institution name**
   - **Connection status** (Connected/Disconnected)
   - **Enrollment & User IDs**
3. Actions:
   - **Reconnect**: Fix disconnected enrollments
   - **Remove**: Delete enrollment (doesn't affect bank account)

### Creating Splitwise Expenses

1. Go to `/transactions` page
2. Select an account to view transactions
3. Find transaction → Click "Add to Splitwise"
4. Modal opens with pre-filled data
5. Adjust if needed → Click "Create Expense"
6. Automatically split 50/50 with configured partner

## Configuration

### Customizing Chart Colors

Edit `components/income-expense-chart.tsx`:

```typescript
const colors = [
  { stroke: 'rgb(var(--red50))', fill: 'rgb(var(--red50))', name: 'red' },
  { stroke: 'rgb(var(--blue50))', fill: 'rgb(var(--blue50))', name: 'blue' },
  // Add more colors...
]
```

### Adjusting Cache Duration

Edit `hooks/use-accounts.ts`:

```typescript
staleTime: 5 * 60 * 1000, // Consider data fresh for X minutes
gcTime: 10 * 60 * 1000,   // Keep in cache for X minutes
```

### Changing Expense Split Ratio

Edit `app/api/splitwise/create-expense/route.ts`:

```typescript
owed_share: (parseFloat(body.cost) * 0.5).toFixed(2), // Change 0.5 to desired ratio
```

## Environment Variables

### Required

```bash
# Teller API (Required for bank connections)
NEXT_PUBLIC_TELLER_APPLICATION_ID=app_xxx
NEXT_PUBLIC_TELLER_ENVIRONMENT=sandbox  # or production
```

### Optional

```bash
# Splitwise API (Only if using expense sharing)
SPLITWISE_API_KEY=xxx
SPLITWISE_USER_ID=123456
SPLITWISE_PARTNER_USER_ID=789012
```

## Security & Privacy

### Data Storage

- **Client-side localStorage**:
  - Teller enrollments (tokens + metadata)
  - Manual cards
  - Health check cache (2 min TTL)
- **Server-side only**:
  - Splitwise API key
  - User IDs
- **Never stored**:
  - Full credit card numbers
  - Bank credentials

### API Security

- ✅ Teller tokens stored client-side (encrypted by Teller)
- ✅ Splitwise key server-side only (never exposed to client)
- ✅ All API routes validate environment variables
- ✅ Designed for localhost use (no authentication layer)

### Production Deployment Checklist

If deploying to production:

- [ ] Add authentication (NextAuth.js recommended)
- [ ] Use HTTPS only
- [ ] Implement rate limiting
- [ ] Add session management
- [ ] Enable CORS restrictions
- [ ] Set secure cookies
- [ ] Add IP whitelisting
- [ ] Implement CSP headers
- [ ] Add request validation middleware

## Troubleshooting

### Chart Not Showing Data

1. **Check enrollments**: Go to `/enroll` - are cards connected?
2. **Check transactions**: Do accounts have recent transactions?
3. **Check date filter**: Try different time periods (7D/30D/90D)
4. **Check card filter**: Make sure cards are selected in dropdown

### "Disconnected" Status

1. Click "Reconnect" button
2. Re-authenticate with bank
3. If issue persists: Remove and re-add enrollment

### Balance Shows $0

- For credit cards, balance is calculated from transactions
- If no transactions exist, balance shows $0
- Fetch transactions by going to `/transactions` page

### Splitwise Integration Not Working

1. Verify `.env.local` has all three Splitwise variables
2. Check user IDs are correct (your ID and partner's ID)
3. Ensure you're friends on Splitwise
4. Restart dev server after changing `.env.local`

### Apple Card Import Failed

1. Ensure CSV is from Apple Wallet export (specific format expected)
2. Check file is not corrupted
3. Try re-exporting from Wallet app

## Development

### Build Commands

```bash
# Development
npm run dev

# Production build
npm run build
npm start

# Type checking
npm run type-check

# Linting
npm run lint
```

### Tech Notes

- **React 18**: Required for CDS visualization library v3.4+
- **Turbopack**: Used for faster dev builds (Next.js 16 default)
- **Server Components**: Used for static layouts, Client Components for interactive UI
- **React Query**: Handles caching, refetching, loading states
- **CDS Components**: All UI uses Coinbase Design System for consistency

## Roadmap

Potential future enhancements:

- [ ] Transaction categorization (ML-based)
- [ ] Budget tracking with alerts
- [ ] Recurring expense detection
- [ ] Export to CSV/Excel
- [ ] Multiple Splitwise partners
- [ ] Mobile app (React Native + CDS Mobile)
- [ ] Receipt OCR and attachment
- [ ] Bill reminders
- [ ] Savings goals tracking
- [ ] Net worth calculation

## Known Issues

- Teller sandbox may have limited transaction history
- Apple Card CSV format may change with iOS updates
- Health check cache may show stale status for 2 minutes
- React Query cache not persisted across page refreshes

## Contributing

This is a personal project, but contributions are welcome:

- Report bugs via GitHub Issues
- Suggest features via Discussions
- Submit PRs with improvements
- Share your fork/customizations

## License

MIT License - See LICENSE file for details.

This project is intended for personal use. Not licensed for commercial use without permission.

## Acknowledgments

- [Teller](https://teller.io/) - Banking API with beautiful OAuth flow
- [Splitwise](https://www.splitwise.com/) - Expense sharing platform
- [Coinbase Design System](https://design.coinbase.com/) - World-class UI components
- [TanStack Query](https://tanstack.com/query) - Powerful data fetching
- [Next.js](https://nextjs.org/) - The React framework for production

---

**Built with ❤️ for personal finance nerds**

For detailed setup instructions, see [SETUP.md](./SETUP.md)
