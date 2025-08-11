import type { TradeIntent } from '@basis/strategy-sdk';
import { ComboStateMachine, type ComboPlan, type ComboLeg } from './stateMachine.js';

export interface ExchangePort {
  place(order: any): Promise<{ id: string; clientId: string; status: string; reason?: string }>;
  cancel(orderId: string): Promise<void>;
}

export interface OrderRouter {
  routeIntent(intent: TradeIntent): Promise<string>;
  handleFill(planId: string, legIndex: number, fill: any): Promise<void>;
  compensatePartialFills(): Promise<void>;
}

export class DefaultOrderRouter implements OrderRouter {
  private stateMachine = new ComboStateMachine();
  
  constructor(
    private exchangePort: ExchangePort,
    private logger: (...args: any[]) => void = console.log
  ) {}

  async routeIntent(intent: TradeIntent): Promise<string> {
    this.logger('Routing trade intent:', intent);

    // Create combo plan for basis trade (spot + future)
    const legs = this.createBasisLegs(intent);
    const plan = this.stateMachine.createPlan(intent.id, intent.strategy, legs);

    this.logger('Created combo plan:', plan.id, 'with', plan.legs.length, 'legs');

    // Execute legs sequentially (in real implementation might be parallel)
    for (let i = 0; i < plan.legs.length; i++) {
      try {
        await this.executeLeg(plan.id, i);
      } catch (error) {
        this.logger('Failed to execute leg', i, 'of plan', plan.id, ':', error);
        this.stateMachine.updateLeg(plan.id, i, { status: 'FAILED' });
        break;
      }
    }

    return plan.id;
  }

  async handleFill(planId: string, legIndex: number, fill: any): Promise<void> {
    this.logger('Handling fill for plan:', planId, 'leg:', legIndex, fill);
    
    this.stateMachine.updateLeg(planId, legIndex, {
      filled: fill.qty,
      status: 'FILLED'
    });

    const plan = this.stateMachine.getPlan(planId);
    if (plan?.state === 'FILLED') {
      this.logger('Combo plan completed:', planId);
    }
  }

  async compensatePartialFills(): Promise<void> {
    const expiredPlans = this.stateMachine.getExpiredPlans();
    
    for (const plan of expiredPlans) {
      this.logger('Compensating expired plan:', plan.id);
      this.stateMachine.markForCompensation(plan.id);
      
      // Create offsetting orders for filled legs
      for (let i = 0; i < plan.legs.length; i++) {
        const leg = plan.legs[i];
        if (leg && leg.filled > 0) {
          this.logger('Creating offset order for leg', i, 'qty:', leg.filled);
          // Stub: create offsetting order
        }
      }
    }
  }

  private createBasisLegs(intent: TradeIntent): Omit<ComboLeg, 'filled' | 'status'>[] {
    // Simplified: create spot + future legs for basis trade
    const qty = intent.N || 1;
    
    return [
      {
        symbol: intent.symbol + '-SPOT',
        side: 'BUY',
        qty: qty,
        price: intent.S0
      },
      {
        symbol: intent.symbol + '-FUTURE',
        side: 'SELL',
        qty: qty,
        price: intent.F0
      }
    ];
  }

  private async executeLeg(planId: string, legIndex: number): Promise<void> {
    const plan = this.stateMachine.getPlan(planId);
    if (!plan) throw new Error(`Plan ${planId} not found`);

    const leg = plan.legs[legIndex];
    if (!leg) throw new Error(`Leg ${legIndex} not found in plan ${planId}`);

    this.logger('Executing leg:', legIndex, leg);

    const orderRequest = {
      clientId: `${planId}-leg-${legIndex}`,
      symbol: leg.symbol,
      instrument: leg.symbol,
      side: leg.side,
      qty: leg.qty,
      price: leg.price
    };

    const ack = await this.exchangePort.place(orderRequest);
    
    this.stateMachine.updateLeg(planId, legIndex, {
      orderId: ack.id,
      status: ack.status === 'ACCEPTED' ? 'PLACED' : 'FAILED'
    });

    if (ack.status !== 'ACCEPTED') {
      throw new Error(`Order rejected: ${ack.reason}`);
    }
  }
}
