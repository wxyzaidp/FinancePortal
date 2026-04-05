# MyFinance Portal - Setup Guide

This guide will walk you through setting up the Teller and Splitwise API integrations for your MyFinance Portal.

## Prerequisites

- Node.js 18+ installed
- A Teller account (for credit card integration)
- A Splitwise account (for expense sharing)

## Table of Contents

1. [Teller API Setup](#teller-api-setup)
2. [Splitwise API Setup](#splitwise-api-setup)
3. [Environment Configuration](#environment-configuration)
4. [Running the Application](#running-the-application)
5. [Troubleshooting](#troubleshooting)

---

## Teller API Setup

Teller provides secure access to banking and credit card data.

### Step 1: Create a Teller Account

1. Go to [https://teller.io/](https://teller.io/)
2. Click on "Sign Up" or "Get Started"
3. Create your account and verify your email

### Step 2: Register Your Application

1. Log in to the Teller Dashboard
2. Navigate to **Applications** section
3. Click **Create Application**
4. Fill in the application details:
   - **Application Name**: MyFinance Portal
   - **Description**: Personal finance tracking portal
   - **Environment**: Development (initially)
5. Save your application

### Step 3: Get Your Access Token

1. In your application settings, you'll find your **Access Token**
2. Copy this token - you'll need it for your `.env.local` file
3. **IMPORTANT**: Keep this token secret and never commit it to version control

### Step 4: Connect Your Credit Cards

1. In the Teller Dashboard, go to **Enrollments**
2. Click **Create Enrollment**
3. Follow the OAuth flow to connect your credit card accounts
4. Select which credit cards you want to track
5. Complete the authentication process with your bank

**Note**: Teller supports most major US banks and credit card providers. Check their [supported institutions](https://teller.io/institutions) page if you have questions.

---

## Splitwise API Setup

Splitwise allows you to track and split expenses with others.

### Step 1: Create a Splitwise Account (if you don't have one)

1. Go to [https://www.splitwise.com/](https://www.splitwise.com/)
2. Sign up for a free account
3. Add your partner/roommate as a friend

### Step 2: Register Your Application

1. Go to [https://secure.splitwise.com/apps](https://secure.splitwise.com/apps)
2. Click **Register your application**
3. Fill in the application details:
   - **Application Name**: MyFinance Portal
   - **Description**: Personal finance tracking
   - **Homepage URL**: http://localhost:3000 (for development)
4. Submit the registration

### Step 3: Get Your API Key

1. After registration, you'll see your application listed
2. Click on your application name
3. Copy the **API Key** (also called Consumer Key)
4. Save this for your `.env.local` file

### Step 4: Get Your User ID

1. Log in to Splitwise
2. Go to your profile: [https://secure.splitwise.com/account](https://secure.splitwise.com/account)
3. Look at the URL or your account settings to find your User ID (it's a number)
4. Note this down

### Step 5: Get Your Partner's User ID

1. Ask your partner to log in to Splitwise
2. Have them navigate to their account settings
3. They can find their User ID in the URL or account details
4. Note this down

**Alternative**: You can also use the Splitwise API to list friends and get their user IDs programmatically.

---

## Environment Configuration

### Step 1: Create Environment File

1. In the project root, copy the example environment file:
   ```bash
   cp .env.local.example .env.local
   ```

### Step 2: Fill in Your API Credentials

Open `.env.local` and fill in all the values:

```env
# Teller API Configuration
TELLER_ACCESS_TOKEN=test_your_actual_teller_token_here

# Splitwise API Configuration
SPLITWISE_API_KEY=your_splitwise_api_key_here
SPLITWISE_USER_ID=your_user_id_number
SPLITWISE_PARTNER_USER_ID=partner_user_id_number

# Optional: If you want to add expenses to a specific group
# SPLITWISE_GROUP_ID=group_id_number
```

### Step 3: Verify Configuration

The application will automatically check for missing environment variables on startup and display helpful warnings in the console.

---

## Running the Application

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Start the Development Server

```bash
npm run dev
```

### Step 3: Open the Application

Open your browser and navigate to:
```
http://localhost:3000
```

You should see the MyFinance Portal dashboard!

---

## Using the Application

### View Your Credit Cards

1. The dashboard will automatically fetch and display all your connected credit cards
2. You'll see the card name, last 4 digits, balance, and institution
3. Click on any card to view its transactions

### View Transactions

1. After selecting a card, transactions will load automatically
2. Use the search bar to filter transactions by merchant name
3. Transactions are sorted by date (newest first)

### Add Expense to Splitwise

1. Find a transaction you want to share with your partner
2. Click the **"Add to Splitwise"** button
3. Review the pre-filled amount and description
4. Modify if needed
5. Click **"Create Expense"**
6. The expense will be automatically split 50/50 with your partner
7. Check your Splitwise app to verify!

---

## Troubleshooting

### No Credit Cards Showing

**Problem**: Cards don't appear in the dashboard

**Solutions**:
- Verify your `TELLER_ACCESS_TOKEN` is correct
- Check that you've enrolled/connected credit cards in the Teller dashboard
- Look at the browser console for error messages
- Check the terminal/server logs for API errors

### Transactions Not Loading

**Problem**: Transactions don't load when clicking a card

**Solutions**:
- Open browser DevTools and check the Network tab
- Look for failed API calls to `/api/teller/transactions`
- Verify the account ID is being passed correctly
- Check server logs for Teller API errors

### Splitwise Expense Creation Fails

**Problem**: Error when trying to create an expense

**Solutions**:
- Verify your `SPLITWISE_API_KEY` is correct
- Confirm both `SPLITWISE_USER_ID` and `SPLITWISE_PARTNER_USER_ID` are correct
- Make sure you and your partner are friends on Splitwise
- Check that the API key has proper permissions
- Look at the browser console and server logs for specific error messages

### Environment Variables Not Working

**Problem**: App says environment variables are missing

**Solutions**:
- Ensure `.env.local` is in the root directory (same level as `package.json`)
- Restart the development server after changing `.env.local`
- Verify there are no typos in environment variable names
- Make sure there are no spaces around the `=` sign

### "Failed to fetch" Errors

**Problem**: Getting network errors

**Solutions**:
- Check your internet connection
- Verify you're not behind a firewall blocking Teller/Splitwise APIs
- Ensure API services are not experiencing outages
- Check CORS settings if you've modified the API routes

---

## Security Best Practices

1. **Never commit `.env.local`** - It's already in `.gitignore`
2. **Keep your API tokens secret** - Don't share them with anyone
3. **Use localhost only** - This app is designed for local use only
4. **Regenerate tokens if exposed** - If you accidentally expose tokens, regenerate them immediately
5. **Review permissions** - Only grant minimum necessary permissions to API applications

---

## API Rate Limits

### Teller
- Check Teller's documentation for current rate limits
- The app uses caching to minimize API calls
- Transactions are cached for 5 minutes by default

### Splitwise
- Free tier: 100 API calls per hour
- The app only makes calls when you manually create expenses
- Should be well within limits for personal use

---

## Next Steps

- Customize the split percentages in `/app/api/splitwise/create-expense/route.ts`
- Add more expense categories
- Modify the UI theme colors in `tailwind.config.ts`
- Add date range filtering (requires additional components)

---

## Getting Help

If you encounter issues:

1. Check the browser console (F12 → Console tab)
2. Check the server logs in your terminal
3. Review Teller documentation: [https://teller.io/docs](https://teller.io/docs)
4. Review Splitwise API docs: [https://dev.splitwise.com/](https://dev.splitwise.com/)

---

## License

This is a personal project for private use. Not licensed for commercial use.
