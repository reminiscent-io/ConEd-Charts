import type { Express } from "express";
import { createServer, type Server } from "http";
import type { UsageDataPoint, UsageResponse, BillData } from "@shared/schema";
import { createBayouClient, BayouInterval, BayouBill } from "./bayou";
import { storage } from "./storage";

/**
 * Converts Bayou bill data to application's BillData format
 */
function convertBayouBillsToBillData(bills: BayouBill[]): BillData[] {
  return bills.map((bill) => ({
    id: bill.id,
    statementDate: bill.statement_date,
    periodStart: bill.period_start,
    periodEnd: bill.period_end,
    totalCost: Number(bill.total_cost.toFixed(2)),
    totalKwh: bill.total_kwh ? Number(bill.total_kwh.toFixed(2)) : undefined,
    billFileUrl: bill.bill_file_url,
  }));
}

/**
 * Converts Bayou interval data to application's UsageDataPoint format
 */
function convertBayouIntervalToUsageData(intervals: BayouInterval[]): UsageResponse {
  const now = new Date();
  const data: UsageDataPoint[] = intervals.map((interval) => {
    const timestamp = new Date(interval.start);
    const hour = timestamp.getHours();

    // Peak hours are 4pm-9pm (16:00-21:00) for ConEd
    const isPeak = hour >= 16 && hour <= 21;

    const kWh = Number(interval.kwh.toFixed(3));

    // If Bayou provides cost, use it; otherwise estimate based on ConEd rates
    let cost: number;
    if (interval.cost !== undefined) {
      cost = Number(interval.cost.toFixed(4));
    } else {
      // ConEd pricing: ~$0.10/kWh off-peak, ~$0.20/kWh peak
      const rate = isPeak ? 0.20 : 0.10;
      cost = Number((kWh * rate).toFixed(4));
    }

    return {
      timestamp: interval.start,
      kWh,
      cost,
      isPeak,
    };
  });

  // Calculate summary
  const totalKwh = data.reduce((sum, point) => sum + point.kWh, 0);
  const estimatedCost = data.reduce((sum, point) => sum + point.cost, 0);
  // Average carbon intensity for NYC grid: ~0.4 kg CO2/kWh
  const carbonImpact = totalKwh * 0.4;

  return {
    data,
    summary: {
      totalKwh: Number(totalKwh.toFixed(2)),
      estimatedCost: Number(estimatedCost.toFixed(2)),
      carbonImpact: Number(carbonImpact.toFixed(2)),
      lastUpdated: now.toISOString(),
    },
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // POST /api/bayou/create-customer - Creates a new Bayou customer and returns onboarding link
  // This initiates the Bayou Energy connection flow
  app.post("/api/bayou/create-customer", async (_req, res) => {
    try {
      console.log("[Routes] Creating Bayou customer...");
      const bayouClient = createBayouClient();
      const customer = await bayouClient.createCustomer();

      // Store customer data
      await storage.setBayouCustomer({
        customerId: customer.id,
        onboardingLink: customer.onboarding_link,
        createdAt: customer.created_at,
        status: "pending",
      });

      console.log(`[Routes] Customer created successfully: ${customer.id}`);

      res.json({
        success: true,
        customerId: customer.id,
        onboardingLink: customer.onboarding_link,
      });
    } catch (error: any) {
      console.error("[Routes] Failed to create customer:", error.message);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to create Bayou customer",
      });
    }
  });

  // GET /api/bayou/customer-status - Checks if customer has completed onboarding
  app.get("/api/bayou/customer-status", async (_req, res) => {
    try {
      const bayouCustomer = await storage.getBayouCustomer();

      if (!bayouCustomer) {
        console.log("[Routes] No Bayou customer found in storage");
        return res.json({
          success: false,
          hasCustomer: false,
          message: "No customer created yet",
        });
      }

      console.log(`[Routes] Checking status for customer: ${bayouCustomer.customerId}`);

      // Check customer status with Bayou API
      const bayouClient = createBayouClient();
      const customerDetails = await bayouClient.getCustomer(bayouCustomer.customerId);

      console.log(`[Routes] Customer details from Bayou:`, JSON.stringify(customerDetails, null, 2));

      // Determine status based on Bayou's boolean flags
      let status: "pending" | "active" | "failed";
      if (!customerDetails.has_filled_credentials) {
        status = "pending"; // User hasn't completed onboarding yet
      } else if (customerDetails.has_filled_credentials && customerDetails.intervals_are_ready) {
        status = "active"; // Onboarding complete and data is ready
      } else if (customerDetails.has_filled_credentials && !customerDetails.intervals_are_ready) {
        status = "pending"; // Credentials filled but Bayou is still scraping data
      } else {
        status = "pending"; // Default to pending
      }

      console.log(`[Routes] Derived status: ${status} (has_filled_credentials: ${customerDetails.has_filled_credentials}, intervals_are_ready: ${customerDetails.intervals_are_ready})`);

      // Update stored customer data
      await storage.setBayouCustomer({
        ...bayouCustomer,
        utilityName: customerDetails.utility,
        status: status,
      });

      // Update connection status
      await storage.setConnectionStatus({
        connected: status === "active",
        utility: customerDetails.utility,
        accountId: undefined,
        lastSync: status === "active" ? new Date().toISOString() : undefined,
      });

      res.json({
        success: true,
        hasCustomer: true,
        customerId: bayouCustomer.customerId,
        status: status,
        utilityName: customerDetails.utility,
        hasFilled: customerDetails.has_filled_credentials,
        intervalsReady: customerDetails.intervals_are_ready,
      });
    } catch (error: any) {
      console.error("[Routes] Failed to check customer status:", error.message);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to check customer status",
      });
    }
  });

  // GET /api/fetch-usage - Returns real 15-minute interval usage data from Bayou
  app.get("/api/fetch-usage", async (_req, res) => {
    try {
      const bayouCustomer = await storage.getBayouCustomer();

      if (!bayouCustomer) {
        return res.status(400).json({
          error: "No Bayou customer found. Please connect your utility first.",
        });
      }

      console.log(`[Routes] Fetching usage data for customer: ${bayouCustomer.customerId}`);

      const bayouClient = createBayouClient();

      // First, check customer status
      const customerDetails = await bayouClient.getCustomer(bayouCustomer.customerId);

      if (!customerDetails.has_filled_credentials) {
        return res.status(202).json({
          message: "Please complete the onboarding process first.",
          status: "pending",
        });
      }

      if (!customerDetails.intervals_are_ready) {
        return res.status(202).json({
          message: "Bayou is still scraping your utility data. Please wait approximately 60 seconds after completing onboarding.",
          status: "pending",
        });
      }

      // Try to fetch interval data first
      const intervals = await bayouClient.getLast24Hours(bayouCustomer.customerId);
      console.log(`[Routes] Fetched ${intervals.length} intervals`);

      // Also fetch bill data
      const bills = await bayouClient.getBills(bayouCustomer.customerId);
      console.log(`[Routes] Fetched ${bills.length} bills from Bayou`);
      const billData = convertBayouBillsToBillData(bills);
      console.log(`[Routes] Converted bill data:`, JSON.stringify(billData, null, 2));

      // Determine what data we have
      let usageData: UsageResponse;
      let dataSource: "intervals" | "bills" | "both";

      if (intervals.length > 0 && bills.length > 0) {
        // We have both interval and bill data
        usageData = convertBayouIntervalToUsageData(intervals);
        usageData.bills = billData;
        usageData.dataSource = "both";
        dataSource = "both";
        console.log(`[Routes] Successfully fetched ${intervals.length} intervals and ${bills.length} bills`);
      } else if (intervals.length > 0) {
        // Only interval data available
        usageData = convertBayouIntervalToUsageData(intervals);
        usageData.dataSource = "intervals";
        dataSource = "intervals";
        console.log(`[Routes] Successfully fetched ${intervals.length} intervals`);
      } else if (bills.length > 0) {
        // Only bill data available - create summary from most recent bill
        const mostRecentBill = bills[0];
        usageData = {
          data: [], // No interval data points
          summary: {
            totalKwh: mostRecentBill.total_kwh || 0,
            estimatedCost: mostRecentBill.total_cost,
            carbonImpact: (mostRecentBill.total_kwh || 0) * 0.4,
            lastUpdated: new Date().toISOString(),
          },
          bills: billData,
          dataSource: "bills",
        };
        dataSource = "bills";
        console.log(`[Routes] No interval data, using ${bills.length} bills instead`);
      } else {
        // No data at all
        return res.status(404).json({
          error: "No interval or bill data available yet. Your utility may not have recent data, or Bayou is still processing.",
          status: "pending",
        });
      }

      // Update connection state
      await storage.setConnectionStatus({
        connected: true,
        utility: customerDetails.utility || "ConEd",
        accountId: undefined,
        lastSync: new Date().toISOString(),
      });

      res.json(usageData);
    } catch (error: any) {
      console.error("[Routes] Failed to fetch usage data:", error.message);
      res.status(500).json({
        error: error.message || "Failed to fetch usage data from Bayou",
      });
    }
  });

  // GET /api/connection-status - Returns current connection status
  app.get("/api/connection-status", async (_req, res) => {
    const connectionStatus = await storage.getConnectionStatus();
    res.json(connectionStatus);
  });

  // POST /api/connect - Creates a Bayou customer (alias for create-customer)
  app.post("/api/connect", async (_req, res) => {
    try {
      const bayouClient = createBayouClient();
      const customer = await bayouClient.createCustomer();

      await storage.setBayouCustomer({
        customerId: customer.id,
        onboardingLink: customer.onboarding_link,
        createdAt: customer.created_at,
        status: "pending",
      });

      res.json({
        success: true,
        customerId: customer.id,
        onboardingLink: customer.onboarding_link,
      });
    } catch (error: any) {
      console.error("[Routes] Failed to create customer:", error.message);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to create Bayou customer",
      });
    }
  });

  // GET /api/bills - Debug endpoint to directly fetch bills
  app.get("/api/bills", async (_req, res) => {
    try {
      const bayouCustomer = await storage.getBayouCustomer();
      if (!bayouCustomer) {
        return res.status(400).json({ error: "No customer found" });
      }

      const bayouClient = createBayouClient();
      const bills = await bayouClient.getBills(bayouCustomer.customerId);
      const billData = convertBayouBillsToBillData(bills);

      res.json({
        success: true,
        count: bills.length,
        bills: billData
      });
    } catch (error: any) {
      console.error("[Routes] Failed to fetch bills:", error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/disconnect - Disconnects from utility and clears Bayou customer
  app.post("/api/disconnect", async (_req, res) => {
    await storage.setConnectionStatus({
      connected: false,
      utility: undefined,
      accountId: undefined,
      lastSync: undefined,
    });

    await storage.setBayouCustomer(null);

    res.json({ success: true });
  });

  return httpServer;
}
