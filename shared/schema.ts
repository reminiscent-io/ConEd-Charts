import { z } from "zod";

// Usage data point for 15-minute intervals
export const usageDataPointSchema = z.object({
  timestamp: z.string(),
  kWh: z.number(),
  cost: z.number(),
  isPeak: z.boolean(),
});

export type UsageDataPoint = z.infer<typeof usageDataPointSchema>;

// Usage response from API
export const usageResponseSchema = z.object({
  data: z.array(usageDataPointSchema),
  summary: z.object({
    totalKwh: z.number(),
    estimatedCost: z.number(),
    carbonImpact: z.number(),
    lastUpdated: z.string(),
  }),
});

export type UsageResponse = z.infer<typeof usageResponseSchema>;

// Connection status
export const connectionStatusSchema = z.object({
  connected: z.boolean(),
  utility: z.string().optional(),
  accountId: z.string().optional(),
  lastSync: z.string().optional(),
});

export type ConnectionStatus = z.infer<typeof connectionStatusSchema>;
