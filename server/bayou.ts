import axios, { AxiosInstance } from "axios";

/**
 * Bayou Energy API Client
 * Docs: https://docs.bayou.energy
 *
 * This service handles all interactions with the Bayou Energy API v2:
 * - Customer creation
 * - User onboarding link generation
 * - Interval data retrieval (15-minute energy usage data)
 */

export interface BayouCustomer {
  id: string;
  onboarding_link: string;
  created_at: string;
}

export interface BayouInterval {
  start: string;
  end: string;
  kwh: number;
  cost?: number;
}

export interface BayouBill {
  id: number;
  statement_date: string;
  period_start: string;
  period_end: string;
  total_cost: number;
  total_kwh?: number;
  bill_file_url?: string;
  status?: string;
}

export interface BayouCustomerDetails {
  id: string;
  utility?: string;
  has_filled_credentials?: boolean;
  intervals_are_ready?: boolean;
  bills_are_ready?: boolean;
  onboarding_link?: string;
  // Additional fields from Bayou API
  email?: string;
  external_id?: string;
}

export class BayouAPIClient {
  private client: AxiosInstance;
  private apiKey: string;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("BAYOU_API_KEY is required. Please set it in your environment variables.");
    }

    this.apiKey = apiKey;

    // Bayou API uses Basic Auth with API key as username, empty password
    this.client = axios.create({
      baseURL: "https://bayou.energy/api/v2",
      auth: {
        username: apiKey,
        password: "", // Password is empty for Bayou API
      },
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 30000, // 30 second timeout
    });
  }

  /**
   * Creates a new customer in Bayou
   * Returns customer ID and onboarding_link for user to connect their utility
   */
  async createCustomer(): Promise<BayouCustomer> {
    try {
      console.log("[Bayou] Creating new customer...");
      const response = await this.client.post<BayouCustomer>("/customers");
      console.log(`[Bayou] Customer created: ${response.data.id}`);
      return response.data;
    } catch (error: any) {
      console.error("[Bayou] Failed to create customer:", error.response?.data || error.message);
      throw new Error(`Failed to create Bayou customer: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * Gets customer details including connection status
   */
  async getCustomer(customerId: string): Promise<BayouCustomerDetails> {
    try {
      console.log(`[Bayou] Fetching customer details: ${customerId}`);
      const response = await this.client.get<BayouCustomerDetails>(`/customers/${customerId}`);
      return response.data;
    } catch (error: any) {
      console.error(`[Bayou] Failed to get customer ${customerId}:`, error.response?.data || error.message);
      throw new Error(`Failed to get customer: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * Formats a Date to ISO string without milliseconds (YYYY-MM-DDTHH:mm:ssZ)
   * Bayou API requires this specific format
   */
  private formatDateForBayou(date: Date): string {
    return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  /**
   * Retrieves interval data (15-minute energy usage) for a customer
   * Note: This will only return data after the user has completed onboarding
   * and Bayou has scraped their utility data (approximately 60 seconds)
   */
  async getIntervals(customerId: string, startDate?: Date, endDate?: Date): Promise<BayouInterval[]> {
    try {
      console.log(`[Bayou] Fetching intervals for customer: ${customerId}`);

      const params: any = {};
      if (startDate) {
        params.start = this.formatDateForBayou(startDate);
        console.log(`[Bayou] Start date: ${params.start}`);
      }
      if (endDate) {
        params.end = this.formatDateForBayou(endDate);
        console.log(`[Bayou] End date: ${params.end}`);
      }

      const response = await this.client.get<{ intervals: BayouInterval[] }>(
        `/customers/${customerId}/intervals`,
        { params }
      );

      console.log(`[Bayou] Retrieved ${response.data.intervals?.length || 0} intervals`);
      return response.data.intervals || [];
    } catch (error: any) {
      console.error(`[Bayou] Failed to get intervals for ${customerId}:`, error.response?.data || error.message);

      // If customer hasn't completed onboarding yet, return empty array
      if (error.response?.status === 404 || error.response?.status === 400) {
        console.log("[Bayou] No interval data available yet (customer may not have completed onboarding)");
        return [];
      }

      throw new Error(`Failed to get intervals: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * Convenience method to get the last 24 hours of interval data
   */
  async getLast24Hours(customerId: string): Promise<BayouInterval[]> {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - 24 * 60 * 60 * 1000); // 24 hours ago
    return this.getIntervals(customerId, startDate, endDate);
  }

  /**
   * Retrieves bill data for a customer
   * Bills typically include monthly usage and costs
   */
  async getBills(customerId: string): Promise<BayouBill[]> {
    try {
      console.log(`[Bayou] Fetching bills for customer: ${customerId}`);

      const response = await this.client.get<{ bills: BayouBill[] }>(
        `/customers/${customerId}/bills`
      );

      console.log(`[Bayou] Retrieved ${response.data.bills?.length || 0} bills`);
      return response.data.bills || [];
    } catch (error: any) {
      console.error(`[Bayou] Failed to get bills for ${customerId}:`, error.response?.data || error.message);

      // If customer hasn't completed onboarding yet, return empty array
      if (error.response?.status === 404 || error.response?.status === 400) {
        console.log("[Bayou] No bill data available yet");
        return [];
      }

      throw new Error(`Failed to get bills: ${error.response?.data?.error || error.message}`);
    }
  }
}

/**
 * Initialize Bayou API client with API key from environment
 */
export function createBayouClient(): BayouAPIClient {
  const apiKey = process.env.BAYOU_API_KEY;

  if (!apiKey) {
    throw new Error(
      "BAYOU_API_KEY environment variable is not set. " +
      "Please add your Bayou API key to Replit Secrets."
    );
  }

  return new BayouAPIClient(apiKey);
}
