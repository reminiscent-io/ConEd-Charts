import { z } from "zod";

// Usage data point for 15-minute intervals
export const usageDataPointSchema = z.object({
  timestamp: z.string(),
  kWh: z.number(),
  cost: z.number(),
  isPeak: z.boolean(),
});

export type UsageDataPoint = z.infer<typeof usageDataPointSchema>;

// Bill data from utility company
export const billDataSchema = z.object({
  id: z.number(),
  statementDate: z.string(),
  periodStart: z.string(),
  periodEnd: z.string(),
  totalCost: z.number(),
  totalKwh: z.number().optional(),
  billFileUrl: z.string().optional(),
});

export type BillData = z.infer<typeof billDataSchema>;

// Usage response from API
export const usageResponseSchema = z.object({
  data: z.array(usageDataPointSchema),
  summary: z.object({
    totalKwh: z.number(),
    estimatedCost: z.number(),
    carbonImpact: z.number(),
    lastUpdated: z.string(),
  }),
  bills: z.array(billDataSchema).optional(),
  dataSource: z.enum(["intervals", "bills", "both"]).optional(),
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
