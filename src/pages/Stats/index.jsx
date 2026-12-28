import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  Container, Row, Col, Card, CardBody, Button,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowTrendUp, faArrowTrendDown, faCoins, faPercent, faChartPie,
  faChevronLeft, faChevronRight, faRepeat, faWallet,
} from '@fortawesome/free-solid-svg-icons';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { Bar, Doughnut } from 'react-chartjs-2';

import { getAllAccountsRequest } from '../../redux/accounts/accountsReducer';
import { getAllCategoriesRequest } from '../../redux/categories/categoriesReducer';
import { getAllTransactionsRequest } from '../../redux/transactions/transactionsReducer';
import { getAllRecurringRequest } from '../../redux/recurring/recurringReducer';
import { getProfileRequest } from '../../redux/profile/profileReducer';
import { useThemeMode, getChartTheme } from '../../helpers/theme';
import MonthPicker from '../../components/ui/MonthPicker';
import ResetFiltersButton from '../../components/ui/ResetFiltersButton';
import LoadingBlock from '../../components/ui/LoadingBlock';
import {
  computeMonthSummary, getMonthSeries, getCategoryTotals, getRecurringProjection,
  computeAccountUnspent, isAccountIncludedInStats,
  filterTransactionsForStats, filterRecurringForStats,
  formatMoney, monthShortLabel, monthLabel, prevMonth, pad2, monthOf, todayStr, budgetPeriodLabel,
} from '../../helpers/finance';

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels, CategoryScale, LinearScale, BarElement);

export default function StatsPage() {
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();
  const themeMode = useThemeMode();
  const chartTheme = getChartTheme(themeMode);

  const { categories } = useSelector((state) => state.categories.value);
  const categoriesLoading = useSelector((state) => state.categories.loading);
  const { accounts } = useSelector((state) => state.accounts.value);
  const accountsLoading = useSelector((state) => state.accounts.loading);
  const { transactions } = useSelector((state) => state.transactions.value);
  const transactionsLoading = useSelector((state) => state.transactions.loading);
  const { recurring } = useSelector((state) => state.recurring.value);
  const recurringLoading = useSelector((state) => state.recurring.loading);
  const { profile } = useSelector((state) => state.profile.value);
  const currency = profile?.currency || 'EUR';
  const loading = accountsLoading || categoriesLoading || transactionsLoading || recurringLoading;
  const salaryDay = Number(profile?.salaryDay) || 1;
  const currentBudgetMonth = monthOf(todayStr(), salaryDay);

  const statsTransactions = useMemo(
    () => filterTransactionsForStats(transactions, accounts),
    [transactions, accounts]
  );
  const statsRecurring = useMemo(
    () => filterRecurringForStats(recurring, accounts),
    [recurring, accounts]
  );
  const statsAccounts = useMemo(
    () => accounts.filter((account) => !account.isArchived && isAccountIncludedInStats(account)),
    [accounts]
  );
  const locale = i18n.language || 'fr';

  const now = new Date();
  const currentYear = String(now.getFullYear());
  const [selectedYear, setSelectedYear] = useState(currentBudgetMonth.slice(0, 4));
  const [selectedMonth, setSelectedMonth] = useState(currentBudgetMonth);
  const periodTouchedRef = useRef(false);
  const [scope, setScope] = useState('year');
  const [breakdownType, setBreakdownType] = useState('expense');
  const [selectedAccount, setSelectedAccount] = useState('all');

  const filteredTransactions = useMemo(() => {
    if (selectedAccount === 'all') return statsTransactions;
    return statsTransactions.filter((tx) => (
      String(tx.accountId) === selectedAccount || String(tx.toAccountId || '') === selectedAccount
    ));
  }, [statsTransactions, selectedAccount]);
  const filteredRecurring = useMemo(() => {
    if (selectedAccount === 'all') return statsRecurring;
    return statsRecurring.filter((rule) => (
      String(rule.accountId) === selectedAccount || String(rule.toAccountId || '') === selectedAccount
    ));
  }, [statsRecurring, selectedAccount]);

  useEffect(() => {
    if (periodTouchedRef.current) return;
    setSelectedMonth(currentBudgetMonth);
    setSelectedYear(currentBudgetMonth.slice(0, 4));
  }, [currentBudgetMonth]);

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllAccountsRequest());
    dispatch(getAllCategoriesRequest());
    dispatch(getAllTransactionsRequest());
    dispatch(getAllRecurringRequest());
  }, [dispatch]);

  const years = useMemo(() => {
    const y = Number(currentYear);
    return Array.from({ length: 9 }, (_, i) => String(y - 4 + i));
  }, [currentYear]);

  const months = useMemo(
    () => Array.from({ length: 12 }, (_, i) => `${selectedYear}-${pad2(i + 1)}`),
    [selectedYear]
  );

  const monthlyRows = useMemo(
    () => months.map((month) => computeMonthSummary(filteredTransactions, month, salaryDay)),
    [months, filteredTransactions, salaryDay]
  );

  const yearTotals = useMemo(() => {
    const income = monthlyRows.reduce((sum, row) => sum + row.income, 0);
    const expenses = monthlyRows.reduce((sum, row) => sum + row.expenses, 0);
    const leftover = income - expenses;
    const savingsRate = income > 0 ? (leftover / income) * 100 : 0;
    const avgLeftover = leftover / 12;
    const bestRow = monthlyRows.reduce(
      (best, row) => (!best || row.leftover > best.leftover ? row : best),
      null
    );
    return { income, expenses, leftover, savingsRate, avgLeftover, bestRow };
  }, [monthlyRows]);

  const objective = Number(profile?.monthlyObjective) || 0;
  const monthsWithActivity = monthlyRows.filter((row) => row.income > 0 || row.expenses > 0);
  const monthsReached = objective > 0
    ? monthsWithActivity.filter((row) => row.leftover >= objective).length
    : 0;

  const sixMonths = useMemo(
    () => getMonthSeries(filteredTransactions, selectedMonth, 6, salaryDay),
    [filteredTransactions, selectedMonth, salaryDay]
  );
  const sixTotals = useMemo(() => {
    const income = sixMonths.reduce((sum, row) => sum + row.income, 0);
    const expenses = sixMonths.reduce((sum, row) => sum + row.expenses, 0);
    return { income, expenses, leftover: income - expenses };
  }, [sixMonths]);

  const categoryTotals = useMemo(
    () => getCategoryTotals(filteredTransactions, categories, scope === 'year'
      ? { year: selectedYear, type: breakdownType, startDay: salaryDay }
      : { month: selectedMonth, type: breakdownType, startDay: salaryDay }),
    [filteredTransactions, categories, scope, selectedYear, selectedMonth, breakdownType, salaryDay]
  );

  const accountUnspent = useMemo(
    () => computeAccountUnspent(
      statsAccounts,
      statsTransactions,
      scope === 'year'
        ? { year: selectedYear, startDay: salaryDay }
        : { month: selectedMonth, startDay: salaryDay }
    ),
    [statsAccounts, statsTransactions, scope, selectedYear, selectedMonth, salaryDay]
  );
  const accountUnspentRows = useMemo(
    () => (selectedAccount === 'all'
      ? accountUnspent.rows
      : accountUnspent.rows.filter((row) => String(row.account._id) === selectedAccount)),
    [accountUnspent, selectedAccount]
  );
  const accountUnspentTotals = useMemo(
    () => accountUnspentRows.reduce(
      (totals, row) => ({
        income: totals.income + row.income,
        expenses: totals.expenses + row.expenses,
        transfers: totals.transfers + row.transfersIn - row.transfersOut,
        unspent: totals.unspent + row.unspent,
      }),
      { income: 0, expenses: 0, transfers: 0, unspent: 0 }
    ),
    [accountUnspentRows]
  );

  const projection = useMemo(
    () => getRecurringProjection(filteredRecurring, currentBudgetMonth, 6, salaryDay),
    [filteredRecurring, currentBudgetMonth, salaryDay]
  );
  const projectionNet = projection.reduce((sum, row) => sum + row.net, 0);
  const projectionIncome = projection.reduce((sum, row) => sum + row.income, 0);
  const projectionExpenses = projection.reduce((sum, row) => sum + row.expenses, 0);

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: chartTheme.legend, usePointStyle: true, boxWidth: 8, padding: 16 },
      },
      datalabels: { display: false },
    },
    scales: {
      x: {
        ticks: { color: chartTheme.ticks },
        grid: { color: chartTheme.grid },
      },
      y: {
        beginAtZero: true,
        ticks: { color: chartTheme.ticks },
        grid: { color: chartTheme.grid },
      },
    },
  };

  const annualData = {
    labels: months.map((month) => monthShortLabel(month, locale)),
    datasets: [
      {
        label: t('txType_income'),
        data: monthlyRows.map((row) => row.income),
        backgroundColor: chartTheme.income,
        borderRadius: 6,
      },
      {
        label: t('txType_expense'),
        data: monthlyRows.map((row) => row.expenses),
        backgroundColor: chartTheme.expense,
        borderRadius: 6,
      },
      {
        label: t('stats_colLeftover'),
        data: monthlyRows.map((row) => row.leftover),
        backgroundColor: chartTheme.leftover,
        borderRadius: 6,
      },
    ],
  };

  const sixMonthsData = {
    labels: sixMonths.map((row) => monthShortLabel(row.month, locale)),
    datasets: [
      {
        label: t('txType_income'),
        data: sixMonths.map((row) => row.income),
        backgroundColor: chartTheme.income,
        borderRadius: 6,
      },
      {
        label: t('txType_expense'),
        data: sixMonths.map((row) => row.expenses),
        backgroundColor: chartTheme.expense,
        borderRadius: 6,
      },
      {
        label: t('stats_colLeftover'),
        data: sixMonths.map((row) => row.leftover),
        backgroundColor: chartTheme.leftover,
        borderRadius: 6,
      },
    ],
  };

  const categoryData = {
    labels: categoryTotals.map((item) => item.name),
    datasets: [
      {
        data: categoryTotals.map((item) => item.amount),
        backgroundColor: categoryTotals.map((item) => item.color),
        borderColor: chartTheme.pieBorder,
        borderWidth: 3,
      },
    ],
  };

  return (
    <Container fluid className="dashboard-page px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-3">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-1">{t('stats_title')}</h1>
                <p className="text-muted mb-0">{t('stats_subtitle')}</p>
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <Button color="light" size="sm" onClick={() => { periodTouchedRef.current = true; setSelectedYear(String(Number(selectedYear) - 1)); }} aria-label={t('previousYear')}>
                  <FontAwesomeIcon icon={faChevronLeft} />
                </Button>
                <select
                  className="form-select"
                  style={{ width: 120 }}
                  value={selectedYear}
                  onChange={(e) => { periodTouchedRef.current = true; setSelectedYear(e.target.value); }}
                >
                  {years.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
                <Button color="light" size="sm" onClick={() => { periodTouchedRef.current = true; setSelectedYear(String(Number(selectedYear) + 1)); }} aria-label={t('nextYear')}>
                  <FontAwesomeIcon icon={faChevronRight} />
                </Button>
                <div className="d-flex align-items-center gap-2">
                  <span className="small text-muted">{t('account')}</span>
                  <select
                    className="form-select form-select-sm"
                    style={{ minWidth: 160, maxWidth: 220 }}
                    value={selectedAccount}
                    onChange={(e) => setSelectedAccount(e.target.value)}
                    aria-label={t('stats_accountFilter')}
                  >
                    <option value="all">{t('stats_allAccounts')}</option>
                    {statsAccounts.map((account) => (
                      <option key={account._id} value={account._id}>{account.name}</option>
                    ))}
                  </select>
                </div>
                <ResetFiltersButton
                  onClick={() => {
                    periodTouchedRef.current = false;
                    setSelectedYear(currentBudgetMonth.slice(0, 4));
                    setSelectedMonth(currentBudgetMonth);
                    setScope('year');
                    setBreakdownType('expense');
                    setSelectedAccount('all');
                  }}
                />
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {loading ? (
        <Card className="dashboard-card border-0 shadow-sm">
          <CardBody>
            <LoadingBlock minHeight={320} />
          </CardBody>
        </Card>
      ) : (
        <>
      <Row className="g-3 mb-4">
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="small text-muted">{t('stats_totalIncome')} {selectedYear}</span>
                <FontAwesomeIcon icon={faArrowTrendUp} className="text-success" />
              </div>
              <div className="h4 fw-bold text-success mb-0 mt-2">{formatMoney(yearTotals.income, currency)}</div>
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="small text-muted">{t('stats_totalExpenses')} {selectedYear}</span>
                <FontAwesomeIcon icon={faArrowTrendDown} className="text-danger" />
              </div>
              <div className="h4 fw-bold text-danger mb-0 mt-2">{formatMoney(yearTotals.expenses, currency)}</div>
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="small text-muted">{t('stats_totalLeftover')} {selectedYear}</span>
                <FontAwesomeIcon icon={faCoins} className={yearTotals.leftover >= 0 ? 'text-success' : 'text-danger'} />
              </div>
              <div className={`h4 fw-bold mb-0 mt-2 ${yearTotals.leftover >= 0 ? 'text-success' : 'text-danger'}`}>
                {formatMoney(yearTotals.leftover, currency)}
              </div>
              <small className="text-muted">{t('stats_avgMonthlyLeftover')}: {formatMoney(yearTotals.avgLeftover, currency)}</small>
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="small text-muted">{t('dashboard_savingsRate')}</span>
                <FontAwesomeIcon icon={faPercent} className="text-primary" />
              </div>
              <div className="h4 fw-bold text-primary mb-0 mt-2">{yearTotals.savingsRate.toFixed(1)}%</div>
              <small className="text-muted">
                {objective > 0
                  ? t('stats_monthsObjective', { count: monthsReached, total: monthsWithActivity.length || 0 })
                  : t('dashboard_noObjective')}
              </small>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mb-4">
        <Col lg={8}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                <h5 className="fw-bold mb-0">{t('stats_annualChart')} {selectedYear}</h5>
                {yearTotals.bestRow && (
                  <small className="text-muted">
                    {t('stats_bestMonth')}: <strong>{monthLabel(yearTotals.bestRow.month, locale)}</strong> ({formatMoney(yearTotals.bestRow.leftover, currency)})
                  </small>
                )}
              </div>
              <div style={{ height: 320 }}>
                <Bar data={annualData} options={barOptions} />
              </div>
            </CardBody>
          </Card>
        </Col>
        <Col lg={4}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-4 d-flex flex-column">
              <h5 className="fw-bold mb-2">{t('stats_categoryBreakdown')}</h5>
              <div className="d-flex flex-wrap gap-1 mb-3">
                <Button size="sm" color={scope === 'year' ? 'primary' : 'light'} onClick={() => setScope('year')}>
                  {t('stats_scope_year')}
                </Button>
                <Button size="sm" color={scope === 'month' ? 'primary' : 'light'} onClick={() => setScope('month')}>
                  {t('stats_scope_month')}
                </Button>
                <span className="mx-1" />
                <Button size="sm" color={breakdownType === 'expense' ? 'danger' : 'light'} onClick={() => setBreakdownType('expense')}>
                  {t('txType_expense')}
                </Button>
                <Button size="sm" color={breakdownType === 'income' ? 'success' : 'light'} onClick={() => setBreakdownType('income')}>
                  {t('txType_income')}
                </Button>
              </div>
              {scope === 'month' && (
                <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                  <Button
                    color="light"
                    size="sm"
                    onClick={() => { periodTouchedRef.current = true; setSelectedMonth(prevMonth(selectedMonth, 1)); }}
                    aria-label={t('previousMonth')}
                  >
                    <FontAwesomeIcon icon={faChevronLeft} />
                  </Button>
                  <MonthPicker
                    value={selectedMonth}
                    onChange={(month) => { periodTouchedRef.current = true; setSelectedMonth(month); }}
                  />
                  <Button
                    color="light"
                    size="sm"
                    onClick={() => { periodTouchedRef.current = true; setSelectedMonth(prevMonth(selectedMonth, -1)); }}
                    aria-label={t('nextMonth')}
                  >
                    <FontAwesomeIcon icon={faChevronRight} />
                  </Button>
                  <span className="small text-muted">
                    {t('period')} : {budgetPeriodLabel(selectedMonth, salaryDay, locale)}
                  </span>
                </div>
              )}
              {categoryTotals.length > 0 ? (
                <div style={{ height: 240 }}>
                  <Doughnut
                    data={categoryData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      cutout: '62%',
                      plugins: {
                        legend: {
                          position: 'bottom',
                          labels: { color: chartTheme.legend, usePointStyle: true, boxWidth: 8, padding: 14 },
                        },
                        datalabels: { display: false },
                      },
                    }}
                  />
                </div>
              ) : (
                <div className="flex-grow-1 d-flex align-items-center justify-content-center text-muted">
                  <span>{t('stats_noData')}</span>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mb-4">
        <Col lg={7}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <h5 className="fw-bold mb-0">{t('stats_6months')}</h5>
                  <small className="text-muted text-lowercase">
                    {t('period')} : {budgetPeriodLabel(selectedMonth, salaryDay, locale)}
                  </small>
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <Button color="light" size="sm" onClick={() => { periodTouchedRef.current = true; setSelectedMonth(prevMonth(selectedMonth, 1)); }} aria-label={t('previousMonth')}>
                    <FontAwesomeIcon icon={faChevronLeft} />
                  </Button>
                  <MonthPicker value={selectedMonth} onChange={(month) => { periodTouchedRef.current = true; setSelectedMonth(month); }} />
                  <Button color="light" size="sm" onClick={() => { periodTouchedRef.current = true; setSelectedMonth(prevMonth(selectedMonth, -1)); }} aria-label={t('nextMonth')}>
                    <FontAwesomeIcon icon={faChevronRight} />
                  </Button>
                </div>
              </div>
              <div className="row g-2 mb-3 text-center">
                <div className="col-4">
                  <div className="p-2 rounded bg-light">
                    <div className="small text-muted">{t('txType_income')}</div>
                    <div className="fw-bold text-success">{formatMoney(sixTotals.income, currency)}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded bg-light">
                    <div className="small text-muted">{t('txType_expense')}</div>
                    <div className="fw-bold text-danger">{formatMoney(sixTotals.expenses, currency)}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded bg-light">
                    <div className="small text-muted">{t('stats_totalLeftover')}</div>
                    <div className={`fw-bold ${sixTotals.leftover >= 0 ? 'text-success' : 'text-danger'}`}>{formatMoney(sixTotals.leftover, currency)}</div>
                  </div>
                </div>
              </div>
              <div style={{ height: 260 }}>
                <Bar data={sixMonthsData} options={barOptions} />
              </div>
            </CardBody>
          </Card>
        </Col>
        <Col lg={5}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-4 d-flex flex-column">
              <h5 className="fw-bold mb-3">
                <FontAwesomeIcon icon={faRepeat} className="me-2 text-primary" />
                {t('stats_projection')}
              </h5>
              <p className="text-muted small">{t('stats_projectionText')}</p>
              {projection.length > 0 && projection.some((row) => row.income > 0 || row.expenses > 0) ? (
                <>
                  <div className="d-flex justify-content-between small mb-2">
                    <span className="text-muted">{t('recurring_fixedIncome')}</span>
                    <span className="fw-semibold text-success">{formatMoney(projectionIncome, currency)}</span>
                  </div>
                  <div className="d-flex justify-content-between small mb-2">
                    <span className="text-muted">{t('recurring_fixedExpenses')}</span>
                    <span className="fw-semibold text-danger">{formatMoney(projectionExpenses, currency)}</span>
                  </div>
                  <div className="d-flex justify-content-between small mb-3">
                    <span className="text-muted">{t('recurring_net')} / 6 {t('months')}</span>
                    <span className={`fw-bold ${projectionNet >= 0 ? 'text-success' : 'text-danger'}`}>{formatMoney(projectionNet, currency)}</span>
                  </div>
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>{t('month')}</th>
                          <th className="text-end">{t('recurring_fixedIncome')}</th>
                          <th className="text-end">{t('recurring_fixedExpenses')}</th>
                          <th className="text-end">{t('recurring_net')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {projection.map((row) => (
                          <tr key={row.month}>
                            <td className="text-capitalize">{monthShortLabel(row.month, locale)}</td>
                            <td className="text-end text-success">{formatMoney(row.income, currency)}</td>
                            <td className="text-end text-danger">{formatMoney(row.expenses, currency)}</td>
                            <td className={`text-end fw-semibold ${row.net >= 0 ? 'text-success' : 'text-danger'}`}>{formatMoney(row.net, currency)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="flex-grow-1 d-flex align-items-center justify-content-center text-muted">
                  <span>{t('stats_noRecurring')}</span>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xs={12}>
          <Card className="dashboard-card border-0 shadow-sm">
            <CardBody className="p-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <FontAwesomeIcon icon={faChartPie} className="text-primary" />
                <h5 className="fw-bold mb-0">{t('stats_bilanTitle')} {selectedYear}</h5>
              </div>
              <div className="table-responsive table-scroll-wide">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>{t('stats_colMonth')}</th>
                      <th className="text-end">{t('stats_colIncome')}</th>
                      <th className="text-end">{t('stats_colExpenses')}</th>
                      <th className="text-end">{t('stats_colLeftover')}</th>
                      <th className="text-end">{t('stats_colRate')}</th>
                      <th className="text-end">{t('stats_colObjective')}</th>
                      <th className="text-center">{t('stats_colStatus')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRows.map((row) => {
                      const hasActivity = row.income > 0 || row.expenses > 0;
                      return (
                        <tr key={row.month} className={row.month === currentBudgetMonth ? 'table-light fw-semibold' : ''}>
                          <td className="text-capitalize">{monthLabel(row.month, locale)}</td>
                          <td className="text-end text-success">{formatMoney(row.income, currency)}</td>
                          <td className="text-end text-danger">{formatMoney(row.expenses, currency)}</td>
                          <td className={`text-end fw-semibold ${row.leftover >= 0 ? 'text-success' : 'text-danger'}`}>
                            {formatMoney(row.leftover, currency)}
                          </td>
                          <td className="text-end">{hasActivity ? `${row.savingsRate.toFixed(1)}%` : '—'}</td>
                          <td className="text-end">{objective > 0 ? formatMoney(objective, currency) : '—'}</td>
                          <td className="text-center">
                            {objective > 0 && hasActivity ? (
                              row.leftover >= objective
                                ? <span className="badge bg-success">{t('stats_statusReached')}</span>
                                : <span className="badge bg-secondary">{t('stats_statusMissed')}</span>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="table-primary fw-bold">
                      <td>{t('total')}</td>
                      <td className="text-end text-success">{formatMoney(yearTotals.income, currency)}</td>
                      <td className="text-end text-danger">{formatMoney(yearTotals.expenses, currency)}</td>
                      <td className={`text-end ${yearTotals.leftover >= 0 ? 'text-success' : 'text-danger'}`}>
                        {formatMoney(yearTotals.leftover, currency)}
                      </td>
                      <td className="text-end">{yearTotals.savingsRate.toFixed(1)}%</td>
                      <td colSpan={2}></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mt-1">
        <Col xs={12}>
          <Card className="dashboard-card border-0 shadow-sm">
            <CardBody className="p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <div className="d-flex align-items-center gap-2">
                  <FontAwesomeIcon icon={faWallet} className="text-primary" />
                  <h5 className="fw-bold mb-0">{t('stats_byAccountTitle')}</h5>
                </div>
                <small className="text-muted text-capitalize">
                  {scope === 'year' ? selectedYear : monthLabel(selectedMonth, locale)}
                </small>
              </div>
              <p className="text-muted small">{t('stats_byAccountHint')}</p>
              {accountUnspentRows.length === 0 ? (
                <p className="text-muted mb-0">{t('stats_noData')}</p>
              ) : (
                <div className="table-responsive table-scroll-wide">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr>
                        <th>{t('account')}</th>
                        <th className="text-end">{t('stats_colIncome')}</th>
                        <th className="text-end">{t('stats_colExpenses')}</th>
                        <th className="text-end">{t('stats_colTransfers')}</th>
                        <th className="text-end">{t('stats_colLeftover')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accountUnspentRows.map((row) => {
                        const isSelected = selectedAccount === String(row.account._id);
                        return (
                          <tr key={row.account._id} className={isSelected ? 'table-light fw-semibold' : ''}>
                            <td>
                              <span className="d-inline-flex align-items-center gap-2">
                                <span
                                  className="d-inline-block rounded-circle flex-shrink-0"
                                  style={{ width: 10, height: 10, backgroundColor: row.account.color || '#3B82F6' }}
                                />
                                {row.account.name}
                              </span>
                            </td>
                            <td className="text-end text-success">{formatMoney(row.income, currency)}</td>
                            <td className="text-end text-danger">{formatMoney(row.expenses, currency)}</td>
                            <td className="text-end">
                              {row.transfersIn > 0 || row.transfersOut > 0 ? (
                                <>
                                  {row.transfersIn > 0 && (
                                    <div className="small text-success">+{formatMoney(row.transfersIn, currency)}</div>
                                  )}
                                  {row.transfersOut > 0 && (
                                    <div className="small text-danger">-{formatMoney(row.transfersOut, currency)}</div>
                                  )}
                                </>
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                            </td>
                            <td className={`text-end fw-semibold ${row.unspent >= 0 ? 'text-success' : 'text-danger'}`}>
                              {formatMoney(row.unspent, currency)}
                            </td>
                          </tr>
                        );
                      })}
                      {selectedAccount === 'all' && (
                        <tr className="table-primary fw-bold">
                          <td>{t('total')}</td>
                          <td className="text-end text-success">{formatMoney(accountUnspentTotals.income, currency)}</td>
                          <td className="text-end text-danger">{formatMoney(accountUnspentTotals.expenses, currency)}</td>
                          <td className="text-end">{formatMoney(accountUnspentTotals.transfers, currency)}</td>
                          <td className={`text-end ${accountUnspentTotals.unspent >= 0 ? 'text-success' : 'text-danger'}`}>
                            {formatMoney(accountUnspentTotals.unspent, currency)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
        </>
      )}
    </Container>
  );
}
