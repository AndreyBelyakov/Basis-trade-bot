export interface AllocationRequest {
  strategyId: string;
  targetUsd: number;
  currentUsd: number;
}

export interface AllocationResult {
  approved: boolean;
  allocatedUsd: number;
  reason?: string;
}

export interface Allocator {
  allocate(request: AllocationRequest): Promise<AllocationResult>;
  getTotalAllocated(): Promise<number>;
  getAvailableCapital(): Promise<number>;
}
