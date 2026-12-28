import moment from 'moment';
import i18n from '../locales/index.jsx';

/** Map an i18n language code to the moment locale used for dates. */
export const momentLocale = (locale) => {
  const value = String(locale || 'fr').toLowerCase();
  if (value.startsWith('en')) return 'en';
  if (value.startsWith('it')) return 'it';
  return 'fr';
};

const numberLocale = () => (
  String(i18n.language || 'fr').toLowerCase().startsWith('it') ? 'it-IT' : 'fr-FR'
);

export const pad2 = (n) => String(n).padStart(2, '0');

export const clampMonthStartDay = (startDay) => {
  const n = Number(startDay);
  return Number.isFinite(n) ? Math.min(31, Math.max(1, Math.floor(n))) : 1;
};

function periodStartInfo(monthKey, day) {
  const [year, monthNum] = String(monthKey).split('-').map(Number);
  const startDom = Math.min(day, daysInMonth(year, monthNum));
  const nextKey = prevMonth(monthKey, -1);
  const [nextYear, nextMonthNum] = nextKey.split('-').map(Number);
  const nextStartDom = Math.min(day, daysInMonth(nextYear, nextMonthNum));
  const endDt = new Date(Date.UTC(nextYear, nextMonthNum - 1, nextStartDom - 1));
  const endDate = `${endDt.getUTCFullYear()}-${pad2(endDt.getUTCMonth() + 1)}-${pad2(endDt.getUTCDate())}`;
  // Fixed naming rule so every budget month exists and periods stay consecutive:
  // early salary days (2-15) name the period after its start month, late days
  // (16-31) name it after the month it ends in (e.g. 20 Dec -> 19 Jan = January).
  return {
    startDate: `${monthKey}-${pad2(startDom)}`,
    endDate,
    labelMonth: day > 15 ? nextKey : monthKey,
  };
}

/**
 * Budget month key (YYYY-MM) containing a date, for a month starting on
 * `startDay` (clamped to each month length). startDay=1 => calendar month.
 * Each period runs from startDay to the day before the next startDay.
 * Naming: startDay 2-15 => period named after its start month
 * (startDay=10, 2026-12-10 -> "2026-12"); startDay 16-31 => named after the
 * month it ends in (startDay=20, 2026-12-01 -> "2026-12" [20 Nov-19 Dec],
 * 2026-12-20 -> "2027-01" [20 Dec-19 Jan]).
 */
export function monthOf(date, startDay = 1) {
  const raw = String(date || '').slice(0, 10);
  if (!raw) return '';
  const calendarMonth = raw.slice(0, 7);
  const day = clampMonthStartDay(startDay);
  if (day <= 1) return calendarMonth;
  const year = Number(raw.slice(0, 4));
  const monthNum = Number(raw.slice(5, 7));
  const dom = Number(raw.slice(8, 10));
  if (!year || !monthNum || !dom) return calendarMonth;
  const startThisMonth = Math.min(day, daysInMonth(year, monthNum));
  const startMonthKey = dom >= startThisMonth ? calendarMonth : prevMonth(calendarMonth, 1);
  return periodStartInfo(startMonthKey, day).labelMonth;
}

export const todayStr = () => moment().format('YYYY-MM-DD');

export const todayMonth = () => moment().format('YYYY-MM');

export const prevMonth = (monthKey, delta = 1) => {
  const [y, m] = String(monthKey).split('-').map(Number);
  const d = new Date(Date.UTC(y, (m - 1) - delta, 1));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`;
};

export const monthLabel = (monthKey, locale = 'fr') => {
  if (!monthKey) return '';
  const m = moment(`${monthKey}-01`).locale(momentLocale(locale));
  return m.format('MMMM YYYY');
};

export const monthShortLabel = (monthKey, locale = 'fr') => {
  if (!monthKey) return '';
  const m = moment(`${monthKey}-01`).locale(momentLocale(locale));
  return m.format('MMM YY');
};

export const daysInMonth = (year, monthNum) => new Date(Date.UTC(year, monthNum, 0)).getUTCDate();

/** Date YYYY-MM-DD for a day in a month, clamped to the month's last day. */
export function dateInMonth(year, monthNum, day) {
  const dim = daysInMonth(Number(year), Number(monthNum));
  const safeDay = Math.min(Math.max(Number(day) || 1, 1), dim);
  return `${year}-${pad2(monthNum)}-${pad2(safeDay)}`;
}

/**
 * Date range [startDate, endDate] covered by budget month `monthKey`.
 * The month is named after the calendar month containing most days of the
 * period: startDay=20 => "2027-01" = 2026-12-20 .. 2027-01-19.
 * startDay=1 => calendar month.
 */
export function monthRange(monthKey, startDay = 1) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(monthKey || ''));
  if (!match) return null;
  const year = Number(match[1]);
  const monthNum = Number(match[2]);
  if (monthNum < 1 || monthNum > 12) return null;
  const day = clampMonthStartDay(startDay);

  if (day <= 1) {
    const lastDom = daysInMonth(year, monthNum);
    return {
      startDate: `${monthKey}-01`,
      endDate: `${monthKey}-${pad2(lastDom)}`,
    };
  }

  const sameStart = periodStartInfo(monthKey, day);
  const info = sameStart.labelMonth === monthKey
    ? sameStart
    : periodStartInfo(prevMonth(monthKey, 1), day);
  return { startDate: info.startDate, endDate: info.endDate };
}

/** Human readable date-to-date period for a budget month. */
export function budgetPeriodLabel(monthKey, startDay = 1, locale = 'fr') {
  const range = monthRange(monthKey, startDay);
  if (!range) return '';
  const loc = momentLocale(locale);
  const start = moment(range.startDate).locale(loc).format('DD MMM YYYY');
  const end = moment(range.endDate).locale(loc).format('DD MMM YYYY');
  return `${start} – ${end}`;
}

export const formatMoney = (amount, currency = 'EUR') => {
  const n = Number(amount) || 0;
  try {
    return new Intl.NumberFormat(numberLocale(), { style: 'currency', currency: currency || 'EUR' }).format(n);
  } catch {
    return `${n.toFixed(2)} €`;
  }
};

export const formatNumber = (amount, decimals = 2) => {
  const n = Number(amount) || 0;
  return new Intl.NumberFormat(numberLocale(), { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);
};

function diffDaysUTC(a, b) {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(ay, am - 1, ad) - Date.UTC(by, bm - 1, bd)) / 86400000);
}

/**
 * Return YYYY-MM-DD occurrence dates of a recurring rule inside a month.
 * Mirrors the backend implementation in generics/finance.js.
 */
export function occurrencesInMonth(rule, month) {
  if (!rule || !/^\d{4}-\d{2}$/.test(String(month || ''))) return [];
  const year = Number(month.slice(0, 4));
  const monthNum = Number(month.slice(5, 7));
  const dim = daysInMonth(year, monthNum);
  const start = rule.startDate ? String(rule.startDate).slice(0, 10) : null;
  const end = rule.endDate ? String(rule.endDate).slice(0, 10) : null;
  const freq = rule.frequency || 'monthly';
  const result = [];

  const push = (date) => {
    if (start && date < start) return;
    if (end && date > end) return;
    result.push(date);
  };

  if (freq === 'monthly') {
    const day = Math.min(Math.max(Number(rule.dayOfMonth) || 1, 1), dim);
    push(`${month}-${pad2(day)}`);
  } else if (freq === 'yearly') {
    const startMonth = start ? Number(start.slice(5, 7)) : null;
    const ruleMonth = Number(rule.monthOfYear) || startMonth || 1;
    if (ruleMonth === monthNum) {
      const day = Math.min(Math.max(Number(rule.dayOfMonth) || 1, 1), dim);
      push(`${month}-${pad2(day)}`);
    }
  } else if (freq === 'weekly') {
    if (!start) return [];
    for (let day = 1; day <= dim; day += 1) {
      const date = `${month}-${pad2(day)}`;
      const diff = diffDaysUTC(date, start);
      if (diff >= 0 && diff % 7 === 0) push(date);
    }
  }

  return result;
}

/** Occurrence dates of a rule inside a budget month (startDay=1 => calendar month). */
export function occurrencesInBudgetMonth(rule, monthKey, startDay = 1) {
  const day = clampMonthStartDay(startDay);
  if (day <= 1) return occurrencesInMonth(rule, monthKey);
  const range = monthRange(monthKey, day);
  if (!range) return [];
  const startMonth = range.startDate.slice(0, 7);
  const endMonth = range.endDate.slice(0, 7);
  const dates = [...occurrencesInMonth(rule, startMonth)];
  if (endMonth !== startMonth) dates.push(...occurrencesInMonth(rule, endMonth));
  return [...new Set(dates)]
    .filter((date) => date >= range.startDate && date <= range.endDate)
    .sort();
}

export function isAccountIncludedInStats(account) {
  return account?.includeInStats !== false;
}

export function getExcludedAccountIds(accounts = []) {
  return new Set(
    accounts.filter((account) => account && account.includeInStats === false).map((account) => account._id)
  );
}

/** Remove transactions linked to accounts excluded from statistics. */
export function filterTransactionsForStats(transactions = [], accounts = []) {
  const excluded = getExcludedAccountIds(accounts);
  if (excluded.size === 0) return transactions;
  return transactions.filter((tx) => (
    !excluded.has(tx.accountId) && !(tx.toAccountId && excluded.has(tx.toAccountId))
  ));
}

/** Remove recurring rules linked to accounts excluded from statistics. */
export function filterRecurringForStats(recurring = [], accounts = []) {
  const excluded = getExcludedAccountIds(accounts);
  if (excluded.size === 0) return recurring;
  return recurring.filter((rule) => !excluded.has(rule.accountId) && !(rule.toAccountId && excluded.has(rule.toAccountId)));
}

/**
 * Total balance (accounts included in statistics) as of a given date,
 * using account initial balances + all transactions up to that date.
 */
export function computeStatsBalanceAt(accounts = [], transactions = [], dateStr) {
  if (!dateStr) return 0;
  const balances = {};
  accounts.forEach((account) => {
    balances[account._id] = Number(account.initialBalance) || 0;
  });

  transactions.forEach((tx) => {
    const txDate = String(tx.date || '').slice(0, 10);
    if (!txDate || txDate > dateStr) return;
    const amount = Number(tx.amount) || 0;
    const fromId = String(tx.accountId || '');
    const toId = tx.toAccountId ? String(tx.toAccountId) : null;
    if (tx.type === 'income') {
      if (balances[fromId] !== undefined) balances[fromId] += amount;
    } else if (tx.type === 'expense') {
      if (balances[fromId] !== undefined) balances[fromId] -= amount;
    } else if (tx.type === 'transfer') {
      if (balances[fromId] !== undefined) balances[fromId] -= amount;
      if (toId && balances[toId] !== undefined) balances[toId] += amount;
    }
  });

  return accounts
    .filter((account) => !account.isArchived && account.includeInStats !== false)
    .reduce((sum, account) => sum + (balances[account._id] || 0), 0);
}

/**
 * Unspent (net money left) per account for a month (`month: YYYY-MM`) or year (`year: YYYY`).
 * Includes transfers so moving money between accounts keeps the total unchanged
 * while showing where the unspent money sits. Accounts excluded from stats are ignored.
 */
export function computeAccountUnspent(accounts = [], transactions = [], { month = null, year = null, startDay = 1 } = {}) {
  const included = accounts.filter((account) => !account.isArchived && account.includeInStats !== false);
  const rowsByAccount = {};
  const rows = included.map((account) => {
    const row = { account, income: 0, expenses: 0, transfersIn: 0, transfersOut: 0, unspent: 0 };
    rowsByAccount[String(account._id)] = row;
    return row;
  });

  transactions.forEach((tx) => {
    const mappedMonth = monthOf(tx.date, startDay);
    if (month && mappedMonth !== month) return;
    if (!month && year && mappedMonth.slice(0, 4) !== String(year)) return;

    const amount = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      const row = rowsByAccount[String(tx.accountId)];
      if (row) { row.income += amount; row.unspent += amount; }
    } else if (tx.type === 'expense') {
      const row = rowsByAccount[String(tx.accountId)];
      if (row) { row.expenses += amount; row.unspent -= amount; }
    } else if (tx.type === 'transfer') {
      const from = rowsByAccount[String(tx.accountId)];
      const to = rowsByAccount[String(tx.toAccountId)];
      if (from) { from.transfersOut += amount; from.unspent -= amount; }
      if (to) { to.transfersIn += amount; to.unspent += amount; }
    }
  });

  const byType = { bank: 0, savings: 0, cash: 0 };
  rows.forEach((row) => {
    const type = row.account.type || 'bank';
    byType[type] = (byType[type] || 0) + row.unspent;
  });
  const total = rows.reduce((sum, row) => sum + row.unspent, 0);

  return { rows, byType, total };
}

/** Compute the current balance of each account from transactions. */
export function computeAccountBalances(accounts = [], transactions = []) {
  const balances = {};
  accounts.forEach((account) => {
    balances[account._id] = Number(account.initialBalance) || 0;
  });

  transactions.forEach((tx) => {
    const amount = Number(tx.amount) || 0;
    const fromId = String(tx.accountId || '');
    const toId = tx.toAccountId ? String(tx.toAccountId) : null;

    if (tx.type === 'income') {
      if (balances[fromId] !== undefined) balances[fromId] += amount;
    } else if (tx.type === 'expense') {
      if (balances[fromId] !== undefined) balances[fromId] -= amount;
    } else if (tx.type === 'transfer') {
      if (balances[fromId] !== undefined) balances[fromId] -= amount;
      if (toId && balances[toId] !== undefined) balances[toId] += amount;
    }
  });

  return balances;
}

/** Income / expenses / leftover for one budget month YYYY-MM. */
export function computeMonthSummary(transactions = [], month, startDay = 1) {
  let income = 0;
  let expenses = 0;
  let count = 0;

  transactions.forEach((tx) => {
    if (monthOf(tx.date, startDay) !== month) return;
    if (tx.type !== 'income' && tx.type !== 'expense') return;
    const amount = Number(tx.amount) || 0;
    if (tx.type === 'income') income += amount;
    else expenses += amount;
    count += 1;
  });

  const leftover = income - expenses;
  const savingsRate = income > 0 ? (leftover / income) * 100 : 0;
  return { month, income, expenses, leftover, savingsRate, count };
}

/** Series of {month, label, income, expenses, leftover, savingsRate} ending at endMonth. */
export function getMonthSeries(transactions = [], endMonth, count = 6, startDay = 1) {
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    months.push(prevMonth(endMonth, i));
  }
  return months.map((month) => computeMonthSummary(transactions, month, startDay));
}

/** Expense/income totals grouped by category for a budget month or year. */
export function getCategoryTotals(
  transactions = [],
  categories = [],
  { month = null, year = null, type = 'expense', startDay = 1 } = {}
) {
  const totals = {};
  transactions.forEach((tx) => {
    if (tx.type !== type) return;
    const mappedMonth = monthOf(tx.date, startDay);
    if (month && mappedMonth !== month) return;
    if (!month && year && mappedMonth.slice(0, 4) !== String(year)) return;
    const key = tx.categoryId ? String(tx.categoryId) : 'none';
    totals[key] = (totals[key] || 0) + (Number(tx.amount) || 0);
  });

  return Object.entries(totals)
    .map(([categoryId, amount]) => {
      const category = categories.find((c) => String(c._id) === categoryId);
      return {
        categoryId: categoryId === 'none' ? null : categoryId,
        name: category?.name || 'Sans catégorie',
        color: category?.color || '#95a5a6',
        icon: category?.icon || 'fa-solid fa-tag',
        amount,
      };
    })
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

/** Fixed recurring income/expenses for a month (planned budget). */
export function getMonthlyFixedTotals(recurring = [], month, startDay = 1) {
  let income = 0;
  let expenses = 0;
  const items = [];

  recurring.forEach((rule) => {
    if (!rule.active) return;
    const dates = occurrencesInBudgetMonth(rule, month, startDay);
    if (!dates.length) return;
    const total = (Number(rule.amount) || 0) * dates.length;
    if (rule.type === 'income') income += total;
    else if (rule.type === 'expense') expenses += total;
    // Transfers only move money between accounts and must not count as income/expenses.
    items.push({ ...rule, occurrences: dates, total });
  });

  return { income, expenses, net: income - expenses, items };
}

/** Add N days to a YYYY-MM-DD date string (UTC, no timezone drift). */
export function addDaysStr(dateStr, days) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

/** Build an array of consecutive YYYY-MM-DD dates starting at startDateStr. */
export function getDateRange(startDateStr, count) {
  return Array.from({ length: count }, (_, i) => addDaysStr(startDateStr, i));
}

/**
 * Upcoming events for the next `days` days using active recurring rules
 * plus already-recorded transactions. A recurring occurrence already present
 * as a transaction (same recurringId + date) is only shown once (as recorded).
 */
export function getUpcomingEvents(recurring = [], transactions = [], startDateStr, days = 7) {
  const dates = getDateRange(startDateStr, days);
  const start = dates[0];
  const end = dates[dates.length - 1];
  const months = [...new Set(dates.map((date) => date.slice(0, 7)))];

  const linkedKeys = new Set();
  transactions.forEach((tx) => {
    if (!tx.recurringId) return;
    const date = String(tx.date || '').slice(0, 10);
    if (date >= start && date <= end) linkedKeys.add(`${tx.recurringId}|${date}`);
  });

  const events = [];

  recurring.forEach((rule) => {
    if (!rule.active) return;
    months.forEach((month) => {
      occurrencesInMonth(rule, month).forEach((date) => {
        if (date < start || date > end) return;
        if (linkedKeys.has(`${rule._id}|${date}`)) return;
        events.push({
          id: `rule-${rule._id}-${date}`,
          date,
          type: rule.type,
          label: rule.label,
          amount: Number(rule.amount) || 0,
          accountId: rule.accountId,
          toAccountId: rule.type === 'transfer' ? (rule.toAccountId || null) : null,
          categoryId: rule.categoryId,
          note: rule.note || '',
          recurringId: rule._id,
          recorded: false,
        });
      });
    });
  });

  transactions.forEach((tx) => {
    const date = String(tx.date || '').slice(0, 10);
    if (date < start || date > end) return;
    events.push({
      id: `tx-${tx._id}`,
      date,
      type: tx.type,
      label: tx.label,
      amount: Number(tx.amount) || 0,
      accountId: tx.accountId,
      toAccountId: tx.toAccountId || null,
      categoryId: tx.categoryId,
      note: tx.note || '',
      recurringId: tx.recurringId || null,
      recorded: true,
    });
  });

  events.sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    if (a.type !== b.type) return a.type === 'income' ? -1 : 1;
    return String(a.label || '').localeCompare(String(b.label || ''));
  });

  const totals = { income: 0, expenses: 0, transfers: 0, net: 0 };
  events.forEach((event) => {
    if (event.type === 'income') totals.income += event.amount;
    else if (event.type === 'expense') totals.expenses += event.amount;
    else if (event.type === 'transfer') totals.transfers += event.amount;
  });
  totals.net = totals.income - totals.expenses;

  return { dates, events, totals };
}

/** Projection of the next N months using active recurring rules only. */
export function getRecurringProjection(recurring = [], startMonth, count = 6, startDay = 1) {
  const rows = [];
  for (let i = 0; i < count; i += 1) {
    const month = prevMonth(startMonth, -i);
    const totals = getMonthlyFixedTotals(recurring, month, startDay);
    rows.push({ month, ...totals });
  }
  return rows;
}
