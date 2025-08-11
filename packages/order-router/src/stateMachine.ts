export enum ComboState {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  FILLED = 'FILLED',
  CANCELLED = 'CANCELLED',
  FAILED = 'FAILED',
  COMPENSATING = 'COMPENSATING'
}

export interface ComboLeg {
  symbol: string;
  side: 'BUY' | 'SELL';
  qty: number;
  price?: number;
  orderId?: string;
  filled: number;
  status: 'PENDING' | 'PLACED' | 'FILLED' | 'CANCELLED' | 'FAILED';
}

export interface ComboPlan {
  id: string;
  strategyId: string;
  intentId: string;
  state: ComboState;
  legs: ComboLeg[];
  timeout: number;
  createdAt: number;
  updatedAt: number;
}

export class ComboStateMachine {
  private plans = new Map<string, ComboPlan>();

  createPlan(intentId: string, strategyId: string, legs: Omit<ComboLeg, 'filled' | 'status'>[]): ComboPlan {
    const plan: ComboPlan = {
      id: `combo-${Date.now()}`,
      strategyId,
      intentId,
      state: ComboState.PENDING,
      legs: legs.map(leg => ({
        ...leg,
        filled: 0,
        status: 'PENDING'
      })),
      timeout: Date.now() + 30000, // 30 second timeout
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    this.plans.set(plan.id, plan);
    return plan;
  }

  updateLeg(planId: string, legIndex: number, update: Partial<ComboLeg>): void {
    const plan = this.plans.get(planId);
    if (!plan || !plan.legs[legIndex]) return;

    Object.assign(plan.legs[legIndex], update);
    plan.updatedAt = Date.now();
    this.updatePlanState(plan);
  }

  private updatePlanState(plan: ComboPlan): void {
    const allFilled = plan.legs.every(leg => leg.status === 'FILLED');
    const anyFailed = plan.legs.some(leg => leg.status === 'FAILED');
    const anyPartial = plan.legs.some(leg => leg.filled > 0 && leg.status !== 'FILLED');

    if (allFilled) {
      plan.state = ComboState.FILLED;
    } else if (anyFailed) {
      plan.state = ComboState.FAILED;
    } else if (anyPartial) {
      plan.state = ComboState.PARTIAL;
    }
  }

  getPlan(planId: string): ComboPlan | undefined {
    return this.plans.get(planId);
  }

  getExpiredPlans(): ComboPlan[] {
    const now = Date.now();
    return Array.from(this.plans.values()).filter(plan => 
      plan.timeout < now && plan.state === ComboState.PENDING
    );
  }

  markForCompensation(planId: string): void {
    const plan = this.plans.get(planId);
    if (plan) {
      plan.state = ComboState.COMPENSATING;
      plan.updatedAt = Date.now();
    }
  }
}
