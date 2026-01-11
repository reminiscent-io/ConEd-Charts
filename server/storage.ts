import type { ConnectionStatus, UsageResponse } from "@shared/schema";

// Storage interface for NYC Power View
// Currently using in-memory storage for connection state
// Can be extended to use database for historical usage data

export interface IStorage {
  getConnectionStatus(): Promise<ConnectionStatus>;
  setConnectionStatus(status: ConnectionStatus): Promise<void>;
}

export class MemStorage implements IStorage {
  private connectionStatus: ConnectionStatus;

  constructor() {
    this.connectionStatus = {
      connected: false,
      utility: undefined,
      accountId: undefined,
      lastSync: undefined,
    };
  }

  async getConnectionStatus(): Promise<ConnectionStatus> {
    return this.connectionStatus;
  }

  async setConnectionStatus(status: ConnectionStatus): Promise<void> {
    this.connectionStatus = status;
  }
}

export const storage = new MemStorage();
