export type SipStatus = 'Active' | 'Paused';

export interface Instalment {
  date: string;
  amount: number;
  units: number;
  status: 'Paid';
}

export interface SipPlan {
  status: SipStatus;
  monthlyAmount: number;
  nextDebit: string;
  totalInvested: number;
  currentValue: number;
  invested: number[];
  value: number[];
  instalments: Instalment[];
}

export interface SipRepository {
  get(): Promise<SipPlan>;
  setStatus(status: SipStatus): Promise<SipPlan>;
  setMonthlyAmount(amount: number): Promise<SipPlan>;
}

export const MIN_MONTHLY_AMOUNT = 25;

function seedPlan(): SipPlan {
  return {
    status: 'Active',
    monthlyAmount: 500,
    nextDebit: 'Jan 5',
    totalInvested: 6250,
    currentValue: 6842,
    invested: [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6250],
    value: [498, 1010, 1535, 2041, 2580, 3069, 3640, 4112, 4731, 5180, 5902, 6480, 6842],
    instalments: [
      { date: 'Dec 5', amount: 500, units: 3.12, status: 'Paid' },
      { date: 'Nov 5', amount: 500, units: 3.25, status: 'Paid' },
      { date: 'Oct 5', amount: 500, units: 3.08, status: 'Paid' },
    ],
  };
}

/** In-memory store until the PostgreSQL follow-up story (ADR-0003). */
export class InMemorySipRepository implements SipRepository {
  private plan = seedPlan();

  async get(): Promise<SipPlan> {
    return structuredClone(this.plan);
  }

  async setStatus(status: SipStatus): Promise<SipPlan> {
    this.plan.status = status;
    return this.get();
  }

  async setMonthlyAmount(amount: number): Promise<SipPlan> {
    this.plan.monthlyAmount = amount;
    return this.get();
  }
}
