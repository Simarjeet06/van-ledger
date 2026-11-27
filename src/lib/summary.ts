import type { Profile } from "./auth";
import type { Category, EntryShift, Shift } from "./constants";
import type { DriverPayment, Expense, Payment } from "./data";

export type ShiftTotals = Record<EntryShift | "total", number>;

function emptyTotals(): ShiftTotals {
  return { day: 0, night: 0, common: 0, total: 0 };
}

function add(totals: ShiftTotals, shift: EntryShift, amount: number) {
  totals[shift] += amount;
  totals.total += amount;
}

export type DriverBalance = {
  driver: Profile;
  salary: number;
  substituteDeductions: number;
  advances: number;
  salaryPaid: number;
  // what is still owed to the driver for this month
  remaining: number;
};

// Driver balance = salary − substitute payments − advances − salary already paid.
export function driverBalances(
  drivers: Profile[],
  expenses: Expense[],
  driverPayments: DriverPayment[],
): DriverBalance[] {
  return drivers.map((driver) => {
    const salary = driver.monthly_salary ?? 0;
    const substituteDeductions = sum(
      expenses.filter((e) => e.category === "substitute" && e.driver_id === driver.id),
    );
    const mine = driverPayments.filter((p) => p.driver_id === driver.id);
    const advances = sum(mine.filter((p) => p.kind === "advance"));
    const salaryPaid = sum(mine.filter((p) => p.kind === "salary"));
    return {
      driver,
      salary,
      substituteDeductions,
      advances,
      salaryPaid,
      remaining: salary - substituteDeductions - advances - salaryPaid,
    };
  });
}

export type Summary = {
  earnings: ShiftTotals;
  expenses: ShiftTotals;
  // salary actually due to regular drivers (after substitute deductions)
  salaries: ShiftTotals;
  profit: ShiftTotals;
  byCategory: { category: Category; amount: number }[];
};

// Each driver's salary is charged to their own shift. The substitute's pay is
// already an expense on that shift, so the driver's salary is counted net of it
// and nothing is paid for twice.
export function summarize(
  expenses: Expense[],
  payments: Payment[],
  balances: DriverBalance[] | null,
): Summary {
  const earnings = emptyTotals();
  const spent = emptyTotals();
  const salaries = emptyTotals();
  const categories = new Map<Category, number>();

  for (const p of payments) add(earnings, p.shift, p.amount);
  for (const e of expenses) {
    add(spent, e.shift, e.amount);
    categories.set(e.category, (categories.get(e.category) ?? 0) + e.amount);
  }
  for (const b of balances ?? []) {
    add(salaries, b.driver.shift as Shift, b.salary - b.substituteDeductions);
  }

  const profit = emptyTotals();
  for (const key of Object.keys(profit) as (keyof ShiftTotals)[]) {
    profit[key] = earnings[key] - spent[key] - salaries[key];
  }

  const byCategory = [...categories.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  return { earnings, expenses: spent, salaries, profit, byCategory };
}

// Per-day earnings and expenses for the month chart.
export function dailySeries(expenses: Expense[], payments: Payment[], days: string[]) {
  const map = new Map(days.map((d) => [d, { date: d, earnings: 0, expenses: 0 }]));
  for (const p of payments) {
    const row = map.get(p.entry_date);
    if (row) row.earnings += p.amount;
  }
  for (const e of expenses) {
    const row = map.get(e.entry_date);
    if (row) row.expenses += e.amount;
  }
  return [...map.values()];
}

function sum(rows: { amount: number }[]): number {
  return rows.reduce((total, r) => total + r.amount, 0);
}
