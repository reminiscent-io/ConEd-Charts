import type { ConnectionStatus, UsageResponse } from "@shared/schema";

// Storage interface for NYC Power View
// Currently using in-memory storage for connection state
// Can be extended to use database for historical usage data

export interface BayouCustomerData {
  customerId: string;
  onboardingLink: string;
  createdAt: string;
  utilityName?: string;
  accountNumber?: string;
  status: "pending" | "active" | "failed";
  lastScrape?: string;
}

export interface IStorage {
  getConnectionStatus(): Promise<ConnectionStatus>;
  setConnectionStatus(status: ConnectionStatus): Promise<void>;
  getBayouCustomer(): Promise<BayouCustomerData | null>;
  setBayouCustomer(customer: BayouCustomerData | null): Promise<void>;
}

export class MemStorage implements IStorage {
  private connectionStatus: ConnectionStatus;
  private bayouCustomer: BayouCustomerData | null;

  constructor() {
    this.connectionStatus = {
      connected: false,
      utility: undefined,
      accountId: undefined,
      lastSync: undefined,
    };
    this.bayouCustomer = null;
  }

  async getConnectionStatus(): Promise<ConnectionStatus> {
    return this.connectionStatus;
  }

  async setConnectionStatus(status: ConnectionStatus): Promise<void> {
    this.connectionStatus = status;
  }

  async getBayouCustomer(): Promise<BayouCustomerData | null> {
    return this.bayouCustomer;
  }

  async setBayouCustomer(customer: BayouCustomerData | null): Promise<void> {
    this.bayouCustomer = customer;
  }
}

export const storage = new MemStorage();
