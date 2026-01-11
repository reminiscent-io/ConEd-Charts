# Bayou Energy API Integration - Setup Guide

Your application is now configured to use the real Bayou Energy API to retrieve ConEd energy data!

## Setup Instructions

### 1. Add Your Bayou API Key to Replit Secrets

1. In Replit, click on the "Tools" tab in the left sidebar
2. Select "Secrets" from the tools menu
3. Add a new secret:
   - **Key**: `BAYOU_API_KEY`
   - **Value**: Your Bayou API key from docs.bayou.energy
4. Click "Add new secret"

The application will automatically use this API key when making requests to Bayou.

### 2. Start Your Application

```bash
npm run dev
```

The application will start and be accessible via your Replit preview URL.

## How the Bayou Integration Works

### Connection Flow

1. **Landing Page** (`/`)
   - User clicks "Connect to ConEd"
   - Application calls `POST /api/bayou/create-customer`
   - Bayou creates a customer and returns an onboarding link
   - Onboarding link opens in a new tab

2. **User Onboarding** (External Bayou Page)
   - User enters their ConEd utility credentials
   - Bayou securely connects to ConEd and begins scraping data
   - This process takes approximately 60 seconds

3. **Automatic Polling**
   - While user completes onboarding, application polls `GET /api/bayou/customer-status` every 5 seconds
   - When status changes to "active", user is automatically redirected to dashboard

4. **Dashboard** (`/dashboard`)
   - Application fetches real interval data via `GET /api/fetch-usage`
   - Displays 15-minute energy usage data from ConEd
   - Updates every minute

## API Endpoints

### Backend Routes

#### `POST /api/bayou/create-customer`
Creates a new Bayou customer and returns onboarding link.

**Response:**
```json
{
  "success": true,
  "customerId": "cust_abc123",
  "onboardingLink": "https://bayou.energy/onboard/xyz"
}
```

#### `GET /api/bayou/customer-status`
Checks if customer has completed onboarding and retrieves connection status.

**Response:**
```json
{
  "success": true,
  "hasCustomer": true,
  "customerId": "cust_abc123",
  "status": "active",
  "utilityName": "ConEd",
  "accountNumber": "1234567890",
  "lastScrape": "2026-01-11T12:00:00Z"
}
```

Status values:
- `pending`: Onboarding not completed or data scraping in progress
- `active`: Successfully connected and data available
- `failed`: Connection failed (invalid credentials)

#### `GET /api/fetch-usage`
Retrieves 15-minute interval energy usage data for the last 24 hours.

**Response:**
```json
{
  "data": [
    {
      "timestamp": "2026-01-11T12:00:00Z",
      "kWh": 0.567,
      "cost": 0.0567,
      "isPeak": false
    }
  ],
  "summary": {
    "totalKwh": 12.34,
    "estimatedCost": 1.85,
    "carbonImpact": 4.94,
    "lastUpdated": "2026-01-11T12:00:00Z"
  }
}
```

#### `POST /api/disconnect`
Disconnects from utility and clears Bayou customer data.

## Key Files

### Server-Side

- **`/home/runner/workspace/server/bayou.ts`**
  - Bayou API client implementation
  - Handles authentication (Basic Auth with API key)
  - Methods: `createCustomer()`, `getCustomer()`, `getIntervals()`, `getLast24Hours()`

- **`/home/runner/workspace/server/routes.ts`**
  - Express routes for Bayou integration
  - Converts Bayou interval data to application format
  - Handles customer status polling

- **`/home/runner/workspace/server/storage.ts`**
  - In-memory storage for customer data
  - Stores: customerId, onboardingLink, status, utilityName, etc.

### Client-Side

- **`/home/runner/workspace/client/src/pages/landing.tsx`**
  - Onboarding flow UI
  - Automatic polling after onboarding link is opened
  - Error handling and status display

- **`/home/runner/workspace/client/src/pages/dashboard.tsx`**
  - Displays real ConEd energy data
  - Auto-refreshes every minute
  - Charts and KPI cards

## Important Notes

### Timing Considerations

1. **Onboarding to Data Availability**: ~60 seconds
   - After user enters credentials, Bayou needs approximately 60 seconds to scrape utility data
   - The application polls status every 5 seconds and automatically redirects when ready

2. **Data Refresh**: 60 seconds
   - Dashboard automatically refetches data every 60 seconds
   - Users can manually refresh using the refresh button

### Error Handling

The application handles several error scenarios:

1. **No API Key**: Clear error message if `BAYOU_API_KEY` is not set
2. **Onboarding Not Complete**: 202 status with helpful message
3. **Failed Connection**: Clear error if utility credentials are invalid
4. **No Data Available**: Handles case where utility has no recent data

### Testing Recommendations

Before connecting your real ConEd account, you can test with Bayou's mock utility:

1. During onboarding, select "speculoos_power" as the utility
2. Use any credentials (mock utility accepts anything)
3. This allows you to test the full flow without real utility credentials

### Data Storage

Currently, customer data is stored in memory (via `MemStorage`). This means:
- Data is lost when server restarts
- For production, consider implementing persistent storage (database)
- The storage interface (`IStorage`) makes it easy to swap implementations

## Troubleshooting

### "BAYOU_API_KEY environment variable is not set"
- Ensure you've added `BAYOU_API_KEY` to Replit Secrets
- Restart your application after adding the secret

### "Bayou is still scraping your utility data"
- Wait approximately 60 seconds after entering credentials
- The application will automatically redirect when ready

### "Failed to connect to utility"
- Double-check your ConEd credentials
- Try disconnecting and reconnecting
- Verify your ConEd account is active

### "No interval data available yet"
- Your utility may not have recent data available
- Wait a few minutes and try refreshing
- Check if your utility provides 15-minute interval data

## Next Steps

1. **Add BAYOU_API_KEY** to Replit Secrets
2. **Start the application** with `npm run dev`
3. **Click "Connect to ConEd"** on the landing page
4. **Complete onboarding** in the new tab that opens
5. **Wait ~60 seconds** for automatic redirect
6. **View your real ConEd data** on the dashboard!

## Support

- Bayou API Documentation: https://docs.bayou.energy
- For issues with Bayou API, contact Bayou Energy support
- For application issues, check server logs in Replit console
