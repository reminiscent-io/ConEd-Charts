import type { Express } from "express";
import { createServer, type Server } from "http";
import type { UsageDataPoint, UsageResponse } from "@shared/schema";

// Mock data generator for ConEd-style 15-minute interval data
// This function can be swapped out with a real Bayou Energy API call later
function generateMockUsageData(): UsageResponse {
  const now = new Date();
  const data: UsageDataPoint[] = [];
  
  // Generate 96 data points (24 hours * 4 intervals per hour)
  for (let i = 95; i >= 0; i--) {
    const timestamp = new Date(now.getTime() - i * 15 * 60 * 1000);
    const hour = timestamp.getHours();
    
    // Peak hours are 4pm-9pm (16:00-21:00)
    const isPeak = hour >= 16 && hour <= 21;
    
    // Simulate realistic usage patterns:
    // - Lower at night (0-6am): 0.2-0.5 kWh
    // - Morning peak (7-9am): 0.8-1.5 kWh
    // - Daytime (10am-3pm): 0.4-0.8 kWh
    // - Evening peak (4-9pm): 1.0-2.0 kWh
    // - Late evening (10pm-midnight): 0.5-0.9 kWh
    let baseUsage: number;
    if (hour >= 0 && hour <= 6) {
      baseUsage = 0.2 + Math.random() * 0.3;
    } else if (hour >= 7 && hour <= 9) {
      baseUsage = 0.8 + Math.random() * 0.7;
    } else if (hour >= 10 && hour <= 15) {
      baseUsage = 0.4 + Math.random() * 0.4;
    } else if (hour >= 16 && hour <= 21) {
      baseUsage = 1.0 + Math.random() * 1.0;
    } else {
      baseUsage = 0.5 + Math.random() * 0.4;
    }
    
    // Add some random variation
    const kWh = Number((baseUsage + (Math.random() - 0.5) * 0.2).toFixed(3));
    
    // ConEd pricing: ~$0.10/kWh off-peak, ~$0.20/kWh peak
    const rate = isPeak ? 0.20 : 0.10;
    const cost = Number((kWh * rate).toFixed(4));
    
    data.push({
      timestamp: timestamp.toISOString(),
      kWh,
      cost,
      isPeak,
    });
  }
  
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

// Store connection state in memory
let connectionState = {
  connected: false,
  utility: undefined as string | undefined,
  accountId: undefined as string | undefined,
  lastSync: undefined as string | undefined,
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // GET /api/fetch-usage - Returns mock 15-minute interval usage data
  // This endpoint can be modified to call Bayou Energy API in production
  app.get("/api/fetch-usage", (_req, res) => {
    // Simulate API delay
    const usageData = generateMockUsageData();
    
    // Update connection state
    connectionState = {
      connected: true,
      utility: "ConEd",
      accountId: "NYC-" + Math.random().toString(36).substring(2, 10).toUpperCase(),
      lastSync: new Date().toISOString(),
    };
    
    res.json(usageData);
  });
  
  // GET /api/connection-status - Returns current connection status
  app.get("/api/connection-status", (_req, res) => {
    res.json(connectionState);
  });
  
  // POST /api/connect - Simulates connecting to utility via Bayou Energy
  app.post("/api/connect", (_req, res) => {
    // In production, this would initiate OAuth flow with Bayou Energy
    connectionState = {
      connected: true,
      utility: "ConEd",
      accountId: "NYC-" + Math.random().toString(36).substring(2, 10).toUpperCase(),
      lastSync: new Date().toISOString(),
    };
    
    res.json({ success: true, ...connectionState });
  });
  
  // POST /api/disconnect - Disconnects from utility
  app.post("/api/disconnect", (_req, res) => {
    connectionState = {
      connected: false,
      utility: undefined,
      accountId: undefined,
      lastSync: undefined,
    };
    
    res.json({ success: true });
  });

  return httpServer;
}
