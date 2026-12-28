import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import {
  Container, Row, Col, Card, CardBody, Button, Progress,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faArrowRightArrowLeft, faWallet, faRepeat, faChartPie,
  faArrowTrendUp, faArrowTrendDown, faCoins, faMoneyBillWave,
  faBuildingColumns, faPiggyBank, faChevronLeft, faChevronRight,
  faCircleInfo, faCalendarDays, faPenToSquare,
} from '@fortawesome/free-solid-svg-icons';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { Bar, Doughnut } from 'react-chartjs-2';

import { useThemeMode, getChartTheme } from '../../helpers/theme';
import TransactionModal from '../../components/Modals/TransactionModal';
import TransferModal from '../../components/Modals/TransferModal';
import FloatingActionMenu from '../../components/ui/FloatingActionMenu';
import { getAllAccountsRequest } from '../../redux/accounts/accountsReducer';
import { getAllCategoriesRequest } from '../../redux/categories/categoriesReducer';
import {
  getAllTransactionsRequest, deleteTransactionRequest,
} from '../../redux/transactions/transactionsReducer';
import { getAllRecurringRequest } from '../../redux/recurring/recurringReducer';
import { getProfileRequest } from '../../redux/profile/profileReducer';
import {
  computeAccountBalances, computeMonthSummary, getMonthSeries, getCategoryTotals,
  getMonthlyFixedTotals, getUpcomingEvents, computeAccountUnspent, filterTransactionsForStats,
  filterRecurringForStats, isAccountIncludedInStats, monthLabel, monthShortLabel,
  prevMonth, todayStr, formatMoney, monthOf, budgetPeriodLabel, momentLocale,
} from '../../helpers/finance';
import MonthPicker from '../../components/ui/MonthPicker';
import ResetFiltersButton from '../../components/ui/ResetFiltersButton';
import ConfirmDeleteButton from '../../components/ui/ConfirmDeleteButton';
import LoadingBlock from '../../components/ui/LoadingBlock';

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels, CategoryScale, LinearScale, BarElement);

export default function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const themeMode = useThemeMode();
  const chartTheme = getChartTheme(themeMode);

  const { accounts } = useSelector((state) => state.accounts.value);
  const accountsLoading = useSelector((state) => state.accounts.loading);
  const { categories } = useSelector((state) => state.categories.value);
  const categoriesLoading = useSelector((state) => state.categories.loading);
  const { transactions } = useSelector((state) => state.transactions.value);
  const transactionsLoading = useSelector((state) => state.transactions.loading);
  const { recurring } = useSelector((state) => state.recurring.value);
  const recurringLoading = useSelector((state) => state.recurring.loading);
  const { profile } = useSelector((state) => state.profile.value);
  const loading = accountsLoading || categoriesLoading || transactionsLoading || recurringLoading;

  const salaryDay = Number(profile?.salaryDay) || 1;
  const currentBudgetMonth = monthOf(todayStr(), salaryDay);
  const [selectedMonth, setSelectedMonth] = useState(currentBudgetMonth);
  const monthTouchedRef = useRef(false);
  const [transactionModalOpen, setTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [unspentPeriod, setUnspentPeriod] = useState('month');
  const [selectedAccount, setSelectedAccount] = useState('all');

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllAccountsRequest());
    dispatch(getAllCategoriesRequest());
    dispatch(getAllTransactionsRequest());
    dispatch(getAllRecurringRequest());
  }, [dispatch]);

  useEffect(() => {
    if (!monthTouchedRef.current) setSelectedMonth(currentBudgetMonth);
  }, [currentBudgetMonth]);

  const currency = profile?.currency || 'EUR';
  const activeAccounts = useMemo(
    () => accounts.filter((account) => !account.isArchived),
    [accounts]
  );
  const balances = useMemo(
    () => computeAccountBalances(accounts, transactions),
    [accounts, transactions]
  );
  const statsAccounts = useMemo(
    () => activeAccounts.filter(isAccountIncludedInStats),
    [activeAccounts]
  );
  const statsTransactions = useMemo(
    () => filterTransactionsForStats(transactions, accounts),
    [transactions, accounts]
  );
  const statsRecurring = useMemo(
    () => filterRecurringForStats(recurring, accounts),
    [recurring, accounts]
  );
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
  const displayedAccounts = useMemo(
    () => (selectedAccount === 'all'
      ? statsAccounts
      : statsAccounts.filter((account) => String(account._id) === selectedAccount)),
    [statsAccounts, selectedAccount]
  );
  const totalBalance = displayedAccounts.reduce((sum, account) => sum + (balances[account._id] || 0), 0);
  const cashBalance = displayedAccounts
    .filter((account) => account.type === 'cash')
    .reduce((sum, account) => sum + (balances[account._id] || 0), 0);

  const monthStats = useMemo(
    () => computeMonthSummary(filteredTransactions, selectedMonth, salaryDay),
    [filteredTransactions, selectedMonth, salaryDay]
  );
  const series6 = useMemo(
    () => getMonthSeries(filteredTransactions, selectedMonth, 6, salaryDay),
    [filteredTransactions, selectedMonth, salaryDay]
  );
  const expenseByCategory = useMemo(
    () => getCategoryTotals(filteredTransactions, categories, {
      month: selectedMonth, type: 'expense', startDay: salaryDay,
    }),
    [filteredTransactions, categories, selectedMonth, salaryDay]
  );
  const planned = useMemo(
    () => getMonthlyFixedTotals(filteredRecurring, selectedMonth, salaryDay),
    [filteredRecurring, selectedMonth, salaryDay]
  );
  const recentTransactions = useMemo(
    () => filteredTransactions
      .filter((tx) => monthOf(tx.date, salaryDay) === selectedMonth)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 5),
    [filteredTransactions, selectedMonth, salaryDay]
  );

  const today = todayStr();
  const upcoming7 = useMemo(
    () => getUpcomingEvents(filteredRecurring, filteredTransactions, today, 7),
    [filteredRecurring, filteredTransactions, today]
  );
  const upcomingGroups = useMemo(() => {
    const map = new Map();
    upcoming7.events.forEach((event) => {
      if (!map.has(event.date)) map.set(event.date, []);
      map.get(event.date).push(event);
    });
    return Array.from(map.entries()).map(([date, events]) => ({ date, events }));
  }, [upcoming7]);

  const totalLeftover6 = series6.reduce((sum, row) => sum + row.leftover, 0);
  const selectedYearOfMonth = selectedMonth.slice(0, 4);
  const unspentData = useMemo(
    () => computeAccountUnspent(
      statsAccounts,
      statsTransactions,
      unspentPeriod === 'year'
        ? { year: selectedYearOfMonth, startDay: salaryDay }
        : { month: selectedMonth, startDay: salaryDay }
    ),
    [statsAccounts, statsTransactions, unspentPeriod, selectedMonth, selectedYearOfMonth, salaryDay]
  );
  const unspentRows = useMemo(
    () => (
      selectedAccount === 'all'
        ? unspentData.rows
        : unspentData.rows.filter((row) => String(row.account._id) === selectedAccount)
    ),
    [unspentData, selectedAccount]
  );
  const unspentByType = useMemo(() => {
    const byType = { bank: 0, savings: 0, cash: 0 };
    unspentRows.forEach((row) => {
      const type = row.account.type || 'bank';
      byType[type] = (byType[type] || 0) + row.unspent;
    });
    return byType;
  }, [unspentRows]);
  const avgLeftover6 = totalLeftover6 / 6;
  const objective = Number(profile?.monthlyObjective) || 0;
  const objectiveProgress = objective > 0
    ? Math.max(0, Math.min(100, (monthStats.leftover / objective) * 100))
    : 0;

  const locale = i18n.language || 'fr';

  const sixMonthData = {
    labels: series6.map((row) => monthShortLabel(row.month, locale)),
    datasets: [
      {
        label: t('txType_income'),
        data: series6.map((row) => row.income),
        backgroundColor: chartTheme.income,
        borderRadius: 6,
      },
      {
        label: t('txType_expense'),
        data: series6.map((row) => row.expenses),
        backgroundColor: chartTheme.expense,
        borderRadius: 6,
      },
      {
        label: t('dashboard_unusedMoney'),
        data: series6.map((row) => row.leftover),
        backgroundColor: chartTheme.leftover,
        borderRadius: 6,
      },
    ],
  };

  const sixMonthOptions = {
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

  const categoryData = {
    labels: expenseByCategory.map((item) => item.name),
    datasets: [
      {
        data: expenseByCategory.map((item) => item.amount),
        backgroundColor: expenseByCategory.map((item) => item.color),
        borderColor: chartTheme.pieBorder,
        borderWidth: 3,
      },
    ],
  };

  const categoryOptions = {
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
  };

  const accountIcon = (type) => {
    if (type === 'cash') return faMoneyBillWave;
    if (type === 'savings') return faPiggyBank;
    return faBuildingColumns;
  };

  const categoryName = (categoryId) => {
    const found = categories.find((category) => category._id === categoryId);
    return found?.name || t('noneCategory');
  };

  const openNewTransaction = () => {
    setEditingTransaction(null);
    setTransactionModalOpen(true);
  };

  const openEditTransaction = (tx) => {
    setEditingTransaction(tx);
    setTransactionModalOpen(true);
  };

  const accountName = (accountId) => {
    const found = accounts.find((account) => account._id === accountId);
    return found?.name || t('noneAccount');
  };

  const unspentTypes = [
    { key: 'bank', labelKey: 'unspent_type_bank', color: '#3B82F6', icon: faBuildingColumns },
    { key: 'savings', labelKey: 'unspent_type_savings', color: '#84CC16', icon: faPiggyBank },
    { key: 'cash', labelKey: 'unspent_type_cash', color: '#14B8A6', icon: faMoneyBillWave },
  ];

  return (
    <Container fluid className="dashboard-page has-fab px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-3">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-1">{t('dashboard_title')}</h1>
                <p className="text-muted mb-0 text-capitalize">
                  {monthLabel(selectedMonth, locale)} · {t('period')} : {budgetPeriodLabel(selectedMonth, salaryDay, locale)}
                </p>
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <div className="d-flex align-items-center gap-2">
                  <Button color="light" size="sm" onClick={() => { monthTouchedRef.current = true; setSelectedMonth(prevMonth(selectedMonth, 1)); }} aria-label={t('previousMonth')}>
                    <FontAwesomeIcon icon={faChevronLeft} />
                  </Button>
                  <MonthPicker value={selectedMonth} onChange={(month) => { monthTouchedRef.current = true; setSelectedMonth(month); }} />
                  <Button color="light" size="sm" onClick={() => { monthTouchedRef.current = true; setSelectedMonth(prevMonth(selectedMonth, -1)); }} aria-label={t('nextMonth')}>
                    <FontAwesomeIcon icon={faChevronRight} />
                  </Button>
                  <div className="d-flex align-items-center gap-2">
                    <span className="small text-muted d-none d-sm-inline">{t('account')}</span>
                    <select
                      className="form-select form-select-sm"
                      style={{ minWidth: 150, maxWidth: 210 }}
                      value={selectedAccount}
                      onChange={(e) => setSelectedAccount(e.target.value)}
                      aria-label={t('dashboard_unspentFilterAccount')}
                    >
                      <option value="all">{t('dashboard_unspentAllAccounts')}</option>
                      {statsAccounts.map((account) => (
                        <option key={account._id} value={account._id}>{account.name}</option>
                      ))}
                    </select>
                  </div>
                  <ResetFiltersButton
                    onClick={() => {
                      monthTouchedRef.current = false;
                      setSelectedMonth(currentBudgetMonth);
                      setUnspentPeriod('month');
                      setSelectedAccount('all');
                    }}
                  />
                </div>
                <div className="header-actions d-none d-md-flex flex-wrap gap-2">
                  <Button color="primary" className="btn-custom" onClick={openNewTransaction}>
                    <FontAwesomeIcon icon={faPlus} className="me-2" />
                    {t('transaction_new')}
                  </Button>
                  <Button color="secondary" outline onClick={() => setTransferModalOpen(true)}>
                    <FontAwesomeIcon icon={faArrowRightArrowLeft} className="me-2" />
                    {t('transfer_title')}
                  </Button>
                </div>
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
        <Col lg={2} md={4} xs={6}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="text-muted small">{t('dashboard_totalBalance')}</span>
                <FontAwesomeIcon icon={faWallet} className="text-primary" />
              </div>
              <h4 className={`fw-bold mb-0 mt-2 ${totalBalance < 0 ? 'text-danger' : 'text-primary'}`}>
                {formatMoney(totalBalance, currency)}
              </h4>
            </CardBody>
          </Card>
        </Col>
        <Col lg={2} md={4} xs={6}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="text-muted small">{t('dashboard_cash')}</span>
                <FontAwesomeIcon icon={faMoneyBillWave} className="text-warning" />
              </div>
              <h4 className={`fw-bold mb-0 mt-2 ${cashBalance < 0 ? 'text-danger' : ''}`}>
                {formatMoney(cashBalance, currency)}
              </h4>
            </CardBody>
          </Card>
        </Col>
        <Col lg={2} md={4} xs={6}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="text-muted small">{t('dashboard_monthIncome')}</span>
                <FontAwesomeIcon icon={faArrowTrendUp} className="text-success" />
              </div>
              <h4 className="fw-bold mb-0 mt-2 text-success">{formatMoney(monthStats.income, currency)}</h4>
            </CardBody>
          </Card>
        </Col>
        <Col lg={2} md={4} xs={6}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="text-muted small">{t('dashboard_monthExpenses')}</span>
                <FontAwesomeIcon icon={faArrowTrendDown} className="text-danger" />
              </div>
              <h4 className="fw-bold mb-0 mt-2 text-danger">{formatMoney(monthStats.expenses, currency)}</h4>
            </CardBody>
          </Card>
        </Col>
        <Col lg={2} md={4} xs={6}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="text-muted small">{t('dashboard_unusedMoney')}</span>
                <FontAwesomeIcon icon={faCoins} className={monthStats.leftover >= 0 ? 'text-success' : 'text-danger'} />
              </div>
              <h4 className={`fw-bold mb-0 mt-2 ${monthStats.leftover >= 0 ? 'text-success' : 'text-danger'}`}>
                {formatMoney(monthStats.leftover, currency)}
              </h4>
              <small className="text-muted">{t('dashboard_savingsRate')}: {monthStats.savingsRate.toFixed(1)}%</small>
            </CardBody>
          </Card>
        </Col>
        <Col lg={2} md={4} xs={6}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <span className="text-muted small">{t('dashboard_objective')}</span>
                <FontAwesomeIcon icon={faChartPie} className="text-info" />
              </div>
              {objective > 0 ? (
                <>
                  <h4 className="fw-bold mb-1 mt-2">{objectiveProgress.toFixed(0)}%</h4>
                  <Progress value={objectiveProgress} color={objectiveProgress >= 100 ? 'success' : 'info'} style={{ height: 6 }} />
                  <small className="text-muted">{formatMoney(monthStats.leftover, currency)} / {formatMoney(objective, currency)}</small>
                </>
              ) : (
                <>
                  <h5 className="fw-bold mb-1 mt-2 text-muted">{t('dashboard_noObjective')}</h5>
                  <Button size="sm" color="link" className="p-0" onClick={() => navigate('/settings')}>
                    {t('dashboard_setObjective')}
                  </Button>
                </>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mb-4">
        <Col lg={8}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-4">
              <h5 className="fw-bold mb-3">{t('dashboard_6months')}</h5>
              <div style={{ height: 300 }}>
                <Bar data={sixMonthData} options={sixMonthOptions} />
              </div>
            </CardBody>
          </Card>
        </Col>
        <Col lg={4}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-4 d-flex flex-column">
              <h5 className="fw-bold mb-3">{t('dashboard_expenseByCategory')}</h5>
              {expenseByCategory.length > 0 ? (
                <div style={{ height: 300 }}>
                  <Doughnut data={categoryData} options={categoryOptions} />
                </div>
              ) : (
                <div className="flex-grow-1 d-flex align-items-center justify-content-center text-muted">
                  <p className="mb-0">{t('dashboard_noExpenses')}</p>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mb-4">
        <Col lg={4}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-4 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">{t('dashboard_accountsOverview')}</h5>
                <Button size="sm" color="link" className="p-0" onClick={() => navigate('/accounts')}>{t('viewAll')}</Button>
              </div>
              {statsAccounts.length === 0 && <p className="text-muted">{activeAccounts.length === 0 ? t('accounts_empty') : t('dashboard_noStatsAccounts')}</p>}
              <div className="d-flex flex-column gap-2">
                {statsAccounts.map((account) => (
                  <div key={account._id} className="d-flex justify-content-between align-items-center p-2 rounded bg-light">
                    <span className="d-flex align-items-center gap-2">
                      <span
                        className="d-inline-flex align-items-center justify-content-center rounded-circle"
                        style={{ width: 32, height: 32, backgroundColor: account.color || '#3B82F6', color: '#fff' }}
                      >
                        <FontAwesomeIcon icon={accountIcon(account.type)} />
                      </span>
                      <span className="fw-semibold">{account.name}</span>
                      {!isAccountIncludedInStats(account) && (
                        <span className="badge bg-secondary">{t('account_excludedBadge')}</span>
                      )}
                    </span>
                    <span className={`fw-bold ${(balances[account._id] || 0) < 0 ? 'text-danger' : ''}`}>
                      {formatMoney(balances[account._id] || 0, currency)}
                    </span>
                  </div>
                ))}
              </div>
              {activeAccounts.length > statsAccounts.length && (
                <small className="text-muted d-block mt-2">
                  {t('dashboard_excludedAccounts', { count: activeAccounts.length - statsAccounts.length })}
                </small>
              )}
              <Button color="light" className="mt-3" onClick={() => navigate('/accounts')}>
                <FontAwesomeIcon icon={faWallet} className="me-2" />
                {t('accounts_title')}
              </Button>
            </CardBody>
          </Card>
        </Col>
        <Col lg={4}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-4 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">{t('dashboard_plannedRecurring')}</h5>
                <Button size="sm" color="link" className="p-0" onClick={() => navigate('/recurring')}>{t('viewAll')}</Button>
              </div>
              <div className="row g-2 mb-3">
                <div className="col-4">
                  <div className="p-2 rounded bg-light text-center">
                    <div className="small text-muted">{t('txType_income')}</div>
                    <div className="fw-bold text-success small">{formatMoney(planned.income, currency)}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded bg-light text-center">
                    <div className="small text-muted">{t('txType_expense')}</div>
                    <div className="fw-bold text-danger small">{formatMoney(planned.expenses, currency)}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded bg-light text-center">
                    <div className="small text-muted">{t('recurring_net')}</div>
                    <div className={`fw-bold small ${planned.net >= 0 ? 'text-success' : 'text-danger'}`}>{formatMoney(planned.net, currency)}</div>
                  </div>
                </div>
              </div>
              {planned.items.length === 0 && <p className="text-muted small">{t('recurring_empty')}</p>}
              <div className="d-flex flex-column gap-1">
                {planned.items.slice(0, 5).map((item) => (
                  <div key={item._id} className="d-flex justify-content-between align-items-center small">
                    <span className="text-truncate me-2">
                      <FontAwesomeIcon icon={faRepeat} className="me-2 text-muted" />
                      {item.label}
                    </span>
                    <span className={`fw-semibold ${item.type === 'income' ? 'text-success' : 'text-danger'}`}>
                      {item.type === 'income' ? '+' : '-'}{formatMoney(item.total, currency)}
                    </span>
                  </div>
                ))}
              </div>
              <Button color="light" className="mt-3" onClick={() => navigate('/recurring')}>
                <FontAwesomeIcon icon={faRepeat} className="me-2" />
                {t('recurring_title')}
              </Button>
            </CardBody>
          </Card>
        </Col>
        <Col lg={4}>
          <Card className="dashboard-card h-100 border-0 shadow-sm">
            <CardBody className="p-4">
              <h5 className="fw-bold mb-3">{t('dashboard_unusedMoneyTitle')}</h5>
              <p className="text-muted small">{t('dashboard_unusedMoneyText')}</p>
              <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                <span className="text-muted small">{t('dashboard_unusedThisMonth')}</span>
                <span className={`fw-bold ${monthStats.leftover >= 0 ? 'text-success' : 'text-danger'}`}>
                  {formatMoney(monthStats.leftover, currency)}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                <span className="text-muted small">{t('dashboard_avgLeftover6m')}</span>
                <span className={`fw-bold ${avgLeftover6 >= 0 ? 'text-success' : 'text-danger'}`}>
                  {formatMoney(avgLeftover6, currency)}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                <span className="text-muted small">{t('dashboard_totalSaved6m')}</span>
                <span className={`fw-bold ${totalLeftover6 >= 0 ? 'text-success' : 'text-danger'}`}>
                  {formatMoney(totalLeftover6, currency)}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center py-2">
                <span className="text-muted small">{t('dashboard_savingsRate')}</span>
                <span className="fw-bold">{monthStats.savingsRate.toFixed(1)}%</span>
              </div>
              <div className="alert alert-light small mt-3 mb-0 d-flex gap-2">
                <FontAwesomeIcon icon={faCircleInfo} className="mt-1 text-primary" />
                <span>{t('dashboard_unusedMoneyHint')}</span>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mb-4">
        <Col xs={12}>
          <Card className="dashboard-card border-0 shadow-sm">
            <CardBody className="p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h5 className="fw-bold mb-1">
                    <FontAwesomeIcon icon={faCoins} className="me-2 text-primary" />
                    {t('dashboard_unspentByAccountTitle')}
                  </h5>
                  <p className="text-muted small mb-0">{t('dashboard_unspentByAccountSubtitle')}</p>
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2 unspent-controls">
                  <div className="d-flex align-items-center gap-1">
                    <Button
                      size="sm"
                      color={unspentPeriod === 'month' ? 'primary' : 'light'}
                      onClick={() => setUnspentPeriod('month')}
                    >
                      {t('dashboard_unspentPeriodMonth')}
                    </Button>
                    <Button
                      size="sm"
                      color={unspentPeriod === 'year' ? 'primary' : 'light'}
                      onClick={() => setUnspentPeriod('year')}
                    >
                      {t('dashboard_unspentPeriodYear')}
                    </Button>
                  </div>
                </div>
              </div>

              <Row className="g-3 mb-3">
                {unspentTypes.map((type) => {
                  const value = Number(unspentByType[type.key]) || 0;
                  return (
                    <Col md={4} xs={12} key={type.key}>
                      <div
                        className="p-3 rounded bg-light d-flex justify-content-between align-items-center h-100"
                        style={{ borderLeft: `4px solid ${type.color}` }}
                      >
                        <div>
                          <div className="small text-muted">{t(type.labelKey)}</div>
                          <div className={`h5 fw-bold mb-0 mt-1 ${value >= 0 ? 'text-success' : 'text-danger'}`}>
                            {value > 0 ? '+' : ''}{formatMoney(value, currency)}
                          </div>
                        </div>
                        <span
                          className="d-inline-flex align-items-center justify-content-center rounded-circle"
                          style={{ width: 38, height: 38, backgroundColor: `${type.color}22`, color: type.color }}
                        >
                          <FontAwesomeIcon icon={type.icon} />
                        </span>
                      </div>
                    </Col>
                  );
                })}
              </Row>

              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <h6 className="fw-bold text-muted text-uppercase small mb-0">
                  {t('dashboard_unspentByAccountListTitle')}
                </h6>
                <small className="text-muted text-capitalize">
                  {unspentPeriod === 'year' ? selectedYearOfMonth : monthLabel(selectedMonth, locale)}
                </small>
              </div>

              {unspentRows.length === 0 ? (
                <p className="text-muted mb-0">{t('unspent_none')}</p>
              ) : (
                <Row className="g-2">
                  {unspentRows.map((row) => (
                    <Col lg={6} xs={12} key={row.account._id}>
                      <div className="d-flex justify-content-between align-items-center p-3 rounded bg-light border gap-2">
                        <div className="d-flex align-items-center gap-2 min-w-0">
                          <span
                            className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                            style={{ width: 36, height: 36, backgroundColor: row.account.color || '#3B82F6', color: '#fff' }}
                          >
                            <FontAwesomeIcon icon={accountIcon(row.account.type)} />
                          </span>
                          <div className="min-w-0">
                            <div className="fw-semibold text-truncate">{row.account.name}</div>
                            <small className="text-muted d-block text-truncate">
                              {t('unspent_income')}: +{formatMoney(row.income, currency)}
                              {' · '}{t('unspent_expenses')}: -{formatMoney(row.expenses, currency)}
                              {row.transfersIn > 0 ? ` · ${t('unspent_transfersIn')}: +${formatMoney(row.transfersIn, currency)}` : ''}
                              {row.transfersOut > 0 ? ` · ${t('unspent_transfersOut')}: -${formatMoney(row.transfersOut, currency)}` : ''}
                            </small>
                          </div>
                        </div>
                        <div className="text-end flex-shrink-0">
                          <div className={`fw-bold ${row.unspent >= 0 ? 'text-success' : 'text-danger'}`}>
                            {row.unspent > 0 ? '+' : ''}{formatMoney(row.unspent, currency)}
                          </div>
                          <small className="text-muted">{t('unspent_label')}</small>
                        </div>
                      </div>
                    </Col>
                  ))}
                </Row>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mb-4">
        <Col lg={8}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                <h5 className="fw-bold mb-0">
                  <FontAwesomeIcon icon={faCalendarDays} className="me-2 text-primary" />
                  {t('dashboard_upcoming7Title')}
                </h5>
                <small className="text-muted">
                  {moment(upcoming7.dates[0]).locale(momentLocale(locale)).format('DD MMM')}
                  {' — '}
                  {moment(upcoming7.dates[upcoming7.dates.length - 1]).locale(momentLocale(locale)).format('DD MMM')}
                </small>
              </div>
              {upcomingGroups.length === 0 ? (
                <p className="text-muted mb-0">{t('dashboard_upcoming7_empty')}</p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {upcomingGroups.map((group) => (
                    <div key={group.date} className="d-flex gap-3 align-items-start">
                      <div className="upcoming-date-box">
                        <span className="upcoming-day">{moment(group.date).format('DD')}</span>
                        <span className="upcoming-month">
                          {moment(group.date).locale(momentLocale(locale)).format('MMM')}
                        </span>
                      </div>
                      <div className="flex-grow-1 min-w-0 d-flex flex-column gap-2">
                        {group.events.map((event) => {
                          const isIncome = event.type === 'income';
                          const isExpense = event.type === 'expense';
                          return (
                            <div key={event.id} className="d-flex justify-content-between align-items-center gap-2 p-2 rounded bg-light">
                              <div className="d-flex align-items-center gap-2 min-w-0">
                                <span className={`upcoming-type-icon ${event.type}`}>
                                  <FontAwesomeIcon icon={isIncome ? faArrowTrendUp : isExpense ? faArrowTrendDown : faArrowRightArrowLeft} />
                                </span>
                                <div className="min-w-0">
                                  <div className="fw-semibold text-truncate">{event.label}</div>
                                  <small className="text-muted d-block text-truncate">
                                    {event.type === 'transfer'
                                      ? `${accountName(event.accountId)} → ${accountName(event.toAccountId)}`
                                      : accountName(event.accountId)}
                                    {event.note ? ` · ${event.note}` : ''}
                                  </small>
                                </div>
                              </div>
                              <div className="text-end flex-shrink-0">
                                <div className={`fw-bold ${isIncome ? 'text-success' : isExpense ? 'text-danger' : 'text-primary'}`}>
                                  {isIncome ? '+' : isExpense ? '-' : ''}{formatMoney(event.amount, currency)}
                                </div>
                                <span className={`badge ${event.recorded ? 'bg-success' : 'bg-primary'}`}>
                                  {event.recorded ? t('dashboard_upcoming7_recorded') : t('dashboard_upcoming7_planned')}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
        <Col lg={4}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-4">
              <h5 className="fw-bold mb-3">{t('dashboard_upcoming7Summary')}</h5>
              <p className="text-muted small">{t('dashboard_upcoming7Hint')}</p>
              <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                <span className="text-muted small">{t('dashboard_upcoming7_receive')}</span>
                <span className="fw-bold text-success">+{formatMoney(upcoming7.totals.income, currency)}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                <span className="text-muted small">{t('dashboard_upcoming7_pay')}</span>
                <span className="fw-bold text-danger">-{formatMoney(upcoming7.totals.expenses, currency)}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                <span className="text-muted small">{t('dashboard_upcoming7_transfer')}</span>
                <span className="fw-bold text-primary">{formatMoney(upcoming7.totals.transfers, currency)}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center py-2">
                <span className="text-muted small">{t('dashboard_upcoming7_net')}</span>
                <span className={`fw-bold ${upcoming7.totals.net >= 0 ? 'text-success' : 'text-danger'}`}>
                  {formatMoney(upcoming7.totals.net, currency)}
                </span>
              </div>
              <Button color="light" className="w-100 mt-3" onClick={() => navigate('/recurring')}>
                <FontAwesomeIcon icon={faRepeat} className="me-2" />
                {t('recurring_title')}
              </Button>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xs={12}>
          <Card className="dashboard-card border-0 shadow-sm">
            <CardBody className="p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">{t('dashboard_recentTransactions')}</h5>
                <Button size="sm" color="link" className="p-0" onClick={() => navigate('/transactions')}>{t('viewAll')}</Button>
              </div>
              {recentTransactions.length === 0 ? (
                <p className="text-muted mb-0">{t('dashboard_noTransactions')}</p>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr>
                        <th>{t('date')}</th>
                        <th>{t('label')}</th>
                        <th>{t('category')}</th>
                        <th>{t('account')}</th>
                        <th className="text-end">{t('amount')}</th>
                        <th className="text-end">{t('actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentTransactions.map((tx) => (
                        <tr key={tx._id}>
                          <td>{String(tx.date || '').slice(0, 10)}</td>
                          <td className="fw-semibold">{tx.label}</td>
                          <td>{tx.type === 'transfer' ? t('txType_transfer') : categoryName(tx.categoryId)}</td>
                          <td>{tx.type === 'transfer' ? `${accountName(tx.accountId)} → ${accountName(tx.toAccountId)}` : accountName(tx.accountId)}</td>
                          <td className={`text-end fw-bold ${tx.type === 'income' ? 'text-success' : tx.type === 'expense' ? 'text-danger' : 'text-primary'}`}>
                            {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}{formatMoney(tx.amount, currency)}
                          </td>
                          <td className="text-end">
                            <div className="d-inline-flex align-items-center gap-1">
                              <Button
                                size="sm"
                                color="light"
                                onClick={() => openEditTransaction(tx)}
                                title={t('edit')}
                                aria-label={t('edit')}
                              >
                                <FontAwesomeIcon icon={faPenToSquare} />
                              </Button>
                              <ConfirmDeleteButton deleteFunction={deleteTransactionRequest} data={tx._id} />
                            </div>
                          </td>
                        </tr>
                      ))}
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

      <FloatingActionMenu
        items={[
          { key: 'transaction', label: t('transaction_new'), icon: faPlus, onClick: openNewTransaction },
          { key: 'transfer', label: t('transfer_title'), icon: faArrowRightArrowLeft, onClick: () => setTransferModalOpen(true) },
        ]}
      />
      <TransactionModal
        isOpen={transactionModalOpen}
        toggle={() => setTransactionModalOpen(false)}
        data={editingTransaction}
        defaultType={editingTransaction?.type || 'expense'}
      />
      <TransferModal
        isOpen={transferModalOpen}
        toggle={() => setTransferModalOpen(false)}
        accounts={accounts}
      />
    </Container>
  );
}
