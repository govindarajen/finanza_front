import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
  Container, Row, Col, Card, CardBody, Button, Input, FormGroup, Label,
  Modal, ModalHeader, ModalBody, ModalFooter, Spinner,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChartLine, faCalendarDays, faChevronLeft, faChevronRight,
  faPlus, faPenToSquare, faBell, faBullseye, faWallet, faCoins, faPiggyBank,
  faBuildingColumns, faMoneyBillWave,
} from '@fortawesome/free-solid-svg-icons';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { Bar, Doughnut } from 'react-chartjs-2';

import {
  getAllTotaleObbRequest,
  createTotaleObbRequest,
  updateTotaleObbRequest,
  deleteTotaleObbRequest,
  bulkDeleteTotaleObbRequest,
  clearTotaleObbError,
} from '../../redux/totaleObb/totaleObbReducer';
import {
  getAllGoalsRequest,
  deleteGoalRequest,
  clearGoalsError,
} from '../../redux/goals/goalsReducer';
import { getProfileRequest } from '../../redux/profile/profileReducer';
import { getAllAccountsRequest } from '../../redux/accounts/accountsReducer';
import { getAllTransactionsRequest } from '../../redux/transactions/transactionsReducer';
import { updateUserPreferencesRequest } from '../../redux/users/userReducer';
import { useThemeMode, getChartTheme } from '../../helpers/theme';
import { formatMoney, computeStatsBalanceAt, dateInMonth, computeAccountBalances } from '../../helpers/finance';
import { subscribeToPush, unsubscribeFromPush } from '../../helpers/push';
import FloatingActionMenu from '../../components/ui/FloatingActionMenu';
import DeleteDropDown from '../../components/ui/deleteDropDown';
import ConfirmDeleteButton from '../../components/ui/ConfirmDeleteButton';
import ResetFiltersButton from '../../components/ui/ResetFiltersButton';
import Pagination from '../../components/ui/Pagination';
import LoadingBlock from '../../components/ui/LoadingBlock';
import CollapsibleSection from '../../components/ui/CollapsibleSection';
import GoalModal from '../../components/Modals/GoalModal';

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels, CategoryScale, LinearScale, BarElement);

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const normalized = value.replace(',', '.').replace(/\s/g, '');
    if (normalized !== '' && !Number.isNaN(Number(normalized))) return Number(normalized);
  }
  return null;
}

function parseFieldValue(value) {
  const raw = String(value ?? '').trim();
  if (raw === '') return null;
  const normalized = raw.replace(/\s/g, '').replace(',', '.');
  if (/^-?\d+(\.\d+)?$/.test(normalized)) return Number(normalized);
  return raw;
}

function textValue(value) {
  return value === null || value === undefined ? '' : String(value);
}

export default function ObjectivesPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const themeMode = useThemeMode();
  const chartTheme = getChartTheme(themeMode);

  const { entries } = useSelector((state) => state.totaleObb.value);
  const { loading, saving, error } = useSelector((state) => state.totaleObb);
  const { goals } = useSelector((state) => state.goals.value);
  const goalsLoading = useSelector((state) => state.goals.loading);
  const goalsError = useSelector((state) => state.goals.error);
  const { profile } = useSelector((state) => state.profile.value);
  const { accounts } = useSelector((state) => state.accounts.value);
  const accountsLoading = useSelector((state) => state.accounts.loading);
  const { transactions } = useSelector((state) => state.transactions.value);
  const transactionsLoading = useSelector((state) => state.transactions.loading);
  const account = useSelector((state) => state.account.value || {});
  const loadingPref = useSelector((state) => state.account.loadingPref);
  const currency = profile?.currency || 'EUR';

  const savedPrefs = account.pref?.objectives || {};
  const preWithdrawalDay = Math.min(Math.max(Number(savedPrefs.preWithdrawalDay) || 7, 1), 31);
  const postWithdrawalDay = Math.min(Math.max(Number(savedPrefs.postWithdrawalDay) || 10, 1), 31);

  const defaultPrefsForm = {
    notificationEnabled: savedPrefs.notificationEnabled === true,
    notificationDay: Number(savedPrefs.notificationDay) || 9,
    preWithdrawalDay,
    postWithdrawalDay,
    pushEnabled: savedPrefs.pushEnabled !== undefined
      ? savedPrefs.pushEnabled === true
      : savedPrefs.notificationEnabled === true,
    emailEnabled: savedPrefs.emailEnabled === true,
  };
  const [accountsSummaryOpen, setAccountsSummaryOpen] = useState(false); // modal account summary
  const [prefsForm, setPrefsForm] = useState(defaultPrefsForm);
  const [selectedYear, setSelectedYear] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [autoFilledAfter, setAutoFilledAfter] = useState(false);
  const [filtersReady, setFiltersReady] = useState(false);
  const reminderOpenedRef = useRef(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [form, setForm] = useState({
    year: new Date().getFullYear(),
    monthNumber: '',
    objective: '',
    actual7: '',
    actual10: '',
    fe: '',
    la: '',
    cash: '',
    note1: '',
    note2: '',
    note: '',
  });

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllAccountsRequest());
    dispatch(getAllTransactionsRequest());
    dispatch(getAllTotaleObbRequest());
    dispatch(getAllGoalsRequest());
    setFiltersReady(true);
  }, [dispatch]);

  useEffect(() => {
    setPrefsForm({
      notificationEnabled: savedPrefs.notificationEnabled === true,
      notificationDay: Number(savedPrefs.notificationDay) || 9,
      preWithdrawalDay: Math.min(Math.max(Number(savedPrefs.preWithdrawalDay) || 7, 1), 31),
      postWithdrawalDay: Math.min(Math.max(Number(savedPrefs.postWithdrawalDay) || 10, 1), 31),
      pushEnabled: savedPrefs.pushEnabled !== undefined
        ? savedPrefs.pushEnabled === true
        : savedPrefs.notificationEnabled === true,
      emailEnabled: savedPrefs.emailEnabled === true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    savedPrefs.notificationEnabled,
    savedPrefs.notificationDay,
    savedPrefs.preWithdrawalDay,
    savedPrefs.postWithdrawalDay,
    savedPrefs.pushEnabled,
    savedPrefs.emailEnabled,
  ]);

  useEffect(() => {
    if (!error) return;
    toast.error(error);
    dispatch(clearTotaleObbError());
  }, [error, dispatch]);

  useEffect(() => {
    if (!goalsError) return;
    toast.error(goalsError);
    dispatch(clearGoalsError());
  }, [goalsError, dispatch]);

  const years = useMemo(
    () => [...new Set(entries.map((entry) => Number(entry.year)))]
      .filter((year) => Number.isFinite(year))
      .sort((a, b) => b - a),
    [entries]
  );

  useEffect(() => {
    if (years.length === 0) return;
    setSelectedYear((prev) => {
      if (prev && years.includes(Number(prev))) return prev;
      const currentYear = new Date().getFullYear();
      return String(years.includes(currentYear) ? currentYear : years[0]);
    });
  }, [years]);

  const rows = useMemo(() => {
    if (!selectedYear) return [];
    return entries
      .filter((entry) => Number(entry.year) === Number(selectedYear))
      .sort((a, b) => {
        const am = a.monthNumber == null ? 99 : Number(a.monthNumber);
        const bm = b.monthNumber == null ? 99 : Number(b.monthNumber);
        if (am !== bm) return am - bm;
        return new Date(a.createdAt) - new Date(b.createdAt);
      });
  }, [entries, selectedYear]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const pagedRows = useMemo(
    () => rows.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize),
    [rows, pageIndex, pageSize]
  );
  const selectedSet = useMemo(() => new Set(selectedIds.map(String)), [selectedIds]);

  useEffect(() => {
    setPageIndex(0);
    setSelectedIds([]);
    setBulkDeleteOpen(false);
  }, [selectedYear]);

  useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
    if (pageIndex > maxPage) setPageIndex(maxPage);
  }, [rows.length, pageIndex, pageSize]);

  const allPageSelected = pagedRows.length > 0
    && pagedRows.every((row) => selectedSet.has(String(row._id)));

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) => (
      prev.some((x) => String(x) === String(id))
        ? prev.filter((x) => String(x) !== String(id))
        : [...prev, id]
    ));
  };

  const toggleSelectPage = () => {
    const ids = pagedRows.map((row) => row._id);
    if (allPageSelected) {
      const keys = new Set(ids.map(String));
      setSelectedIds((prev) => prev.filter((id) => !keys.has(String(id))));
    } else {
      setSelectedIds((prev) => {
        const map = new Map(prev.map((id) => [String(id), id]));
        ids.forEach((id) => map.set(String(id), id));
        return [...map.values()];
      });
    }
  };

  const yearIndex = years.findIndex((year) => String(year) === String(selectedYear));
  const goYear = (delta) => {
    const nextIndex = yearIndex + delta;
    if (nextIndex >= 0 && nextIndex < years.length) {
      setSelectedYear(String(years[nextIndex]));
    }
  };

  const summary = useMemo(() => {
    const objectives = [];
    const actual10 = [];
    const gaps = [];
    rows.forEach((row) => {
      const obj = toNumber(row.objective);
      const act = toNumber(row.actual10);
      if (obj !== null) objectives.push(obj);
      if (act !== null) actual10.push(act);
      if (obj !== null && act !== null) gaps.push(act - obj);
    });
    const avg = (list) => (list.length ? list.reduce((sum, v) => sum + v, 0) / list.length : null);
    return {
      avgObjective: avg(objectives),
      avgActual10: avg(actual10),
      avgGap: avg(gaps),
      trackedMonths: rows.filter((row) => (
        ['objective', 'actual7', 'actual10', 'fe', 'la', 'cash'].some((key) => toNumber(row[key]) !== null)
        || row.note1 || row.note2 || row.note
      )).length,
    };
  }, [rows]);

  const activeAccounts = useMemo(
    () => accounts.filter((account) => !account.isArchived),
    [accounts]
  );
  const balances = useMemo(
    () => computeAccountBalances(accounts, transactions),
    [accounts, transactions]
  );
  const totalBalance = useMemo(
    () => activeAccounts.reduce((sum, account) => sum + (balances[account._id] || 0), 0),
    [activeAccounts, balances]
  );
  const goalsSummary = useMemo(() => {
    let allocatedTotal = 0;
    goals.forEach((goal) => {
      (Array.isArray(goal.allocations) ? goal.allocations : []).forEach((allocation) => {
        allocatedTotal += Number(allocation.amount) || 0;
      });
    });
    return {
      allocatedTotal,
      availableTotal: totalBalance - allocatedTotal,
    };
  }, [goals, totalBalance]);
  const goalAllocatedPct = totalBalance > 0
    ? Math.max(0, Math.min(100, (goalsSummary.allocatedTotal / totalBalance) * 100))
    : 0;
  const goalsDataLoading = goalsLoading || accountsLoading || transactionsLoading;

  const donutTooltipLabel = (ctx) => (
    `${ctx.label}: ${formatMoney(Number(ctx.parsed) || 0, currency)}`
  );
  const overallDonutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '72%',
    plugins: {
      legend: { display: false },
      datalabels: { display: false },
      tooltip: { callbacks: { label: donutTooltipLabel } },
    },
  };
  const overallFilled = Math.max(0, goalsSummary.allocatedTotal);
  const overallRest = Math.max(0, goalsSummary.availableTotal);
  const overallDonutData = {
    labels: [t('objectives_goalsAllocated'), t('objectives_goalsAvailable')],
    datasets: [
      {
        data: (overallFilled + overallRest) > 0 ? [overallFilled, overallRest] : [0, 1],
        backgroundColor: [chartTheme.leftover, chartTheme.track],
        hoverBackgroundColor: [chartTheme.leftover, chartTheme.track],
        borderWidth: 0,
      },
    ],
  };

  const buildGoalDonut = (goal) => {
    const allocated = (Array.isArray(goal.allocations) ? goal.allocations : [])
      .reduce((sum, allocation) => sum + (Number(allocation.amount) || 0), 0);
    const target = Math.max(0, Number(goal.targetAmount) || 0);
    const filled = Math.min(Math.max(0, allocated), target);
    const remaining = Math.max(0, target - filled);
    const goalColor = goal.color || '#3B82F6';
    return {
      allocated,
      target,
      stillNeeded: Math.max(0, target - allocated),
      pct: target > 0 ? (allocated / target) * 100 : 0,
      data: {
        labels: [t('objectives_goalsAllocated'), t('objectives_goalsRemainingToTarget')],
        datasets: [
          {
            data: (filled + remaining) > 0 ? [filled, remaining] : [0, 1],
            backgroundColor: [goalColor, chartTheme.track],
            hoverBackgroundColor: [goalColor, chartTheme.track],
            borderWidth: 0,
          },
        ],
      },
    };
  };

  const accountNameOf = (accountId) => (
    accounts.find((account) => String(account._id) === String(accountId))?.name
    || t('objectives_goalsUnknownAccount')
  );

  const accountIconFor = (type) => {
    if (type === 'cash') return faMoneyBillWave;
    if (type === 'savings') return faPiggyBank;
    return faBuildingColumns;
  };

  const openNewGoal = () => {
    setEditingGoal(null);
    setGoalModalOpen(true);
  };
  const openEditGoal = (goal) => {
    setEditingGoal(goal);
    setGoalModalOpen(true);
  };
  const closeGoalModal = () => {
    setGoalModalOpen(false);
    setEditingGoal(null);
  };

  const displayValue = (value) => {
    if (value === null || value === undefined || value === '') return '—';
    const number = toNumber(value);
    return number !== null ? formatMoney(number, currency) : String(value);
  };

  const displayFe = (row) => {
    const after = toNumber(row.actual10);
    const before = toNumber(row.actual7);
    if (after !== null && before !== null) return formatMoney(after - before, currency);
    return displayValue(row.fe);
  };

  const notesOf = (row) => [row.note1, row.note2, row.note].filter(Boolean).join(' · ');

  const monthLabelOf = (row) => {
    if (row.monthNumber) return t(`month_${row.monthNumber}`);
    return row.month || '—';
  };

  const statsBalanceFor = (year, monthNumber) => {
    if (!year || !monthNumber) return null;
    const date = dateInMonth(Number(year), Number(monthNumber), postWithdrawalDay);
    return { date, value: computeStatsBalanceAt(accounts, transactions, date) };
  };

  const getEmptyForm = (year) => ({
    year: year || selectedYear || new Date().getFullYear(),
    monthNumber: '',
    objective: '',
    actual7: '',
    actual10: '',
    fe: '',
    la: '',
    cash: '',
    note1: '',
    note2: '',
    note: '',
  });

  const closeModal = () => {
    setModalOpen(false);
    setEditingEntry(null);
    setIsDeleteOpen(false);
    setAutoFilledAfter(false);
  };

  const openNewEntry = (overrides = {}) => {
    const year = overrides.year || selectedYear || new Date().getFullYear();
    const monthNumber = overrides.monthNumber ?? '';
    setEditingEntry(null);
    setIsDeleteOpen(false);
    setForm({
      ...getEmptyForm(year),
      monthNumber,
      actual10: overrides.actual10 !== undefined && overrides.actual10 !== null ? String(overrides.actual10) : '',
    });
    setAutoFilledAfter(overrides.autoFilled === true);
    setModalOpen(true);
  };

  const openEditEntry = (row, options = {}) => {
    const year = row.year ?? selectedYear ?? new Date().getFullYear();
    const monthNumber = row.monthNumber ?? '';
    let actual10Value = textValue(row.actual10);
    let autoFilled = false;
    if (options.prefillAfter && actual10Value.trim() === '') {
      const stats = statsBalanceFor(year, monthNumber);
      if (stats) {
        actual10Value = String(stats.value);
        autoFilled = true;
      }
    }
    setEditingEntry(row);
    setIsDeleteOpen(false);
    setForm({
      year,
      monthNumber,
      objective: textValue(row.objective),
      actual7: textValue(row.actual7),
      actual10: actual10Value,
      fe: textValue(row.fe),
      la: textValue(row.la),
      cash: textValue(row.cash),
      note1: row.note1 || '',
      note2: row.note2 || '',
      note: row.note || '',
    });
    setAutoFilledAfter(autoFilled);
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('reminder') !== '1' || reminderOpenedRef.current) return;
    if (!filtersReady || loading || accountsLoading || transactionsLoading) return;
    const now = new Date();
    const year = now.getFullYear();
    const monthNumber = now.getMonth() + 1;
    const existing = entries.find(
      (entry) => Number(entry.year) === year && Number(entry.monthNumber) === monthNumber
    );
    if (existing) {
      openEditEntry(existing, { prefillAfter: true });
    } else {
      const stats = statsBalanceFor(year, monthNumber);
      openNewEntry({
        year,
        monthNumber,
        actual10: stats ? stats.value : '',
        autoFilled: true,
      });
    }
    reminderOpenedRef.current = true;
    navigate('/objectives', { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, filtersReady, loading, accountsLoading, transactionsLoading, entries]);

  const handleSavePrefs = async () => {
    const clampDay = (value) => Math.min(31, Math.max(1, Number(value) || 1));
    const prefs = {
      notificationEnabled: !!prefsForm.notificationEnabled,
      notificationDay: clampDay(prefsForm.notificationDay),
      preWithdrawalDay: clampDay(prefsForm.preWithdrawalDay),
      postWithdrawalDay: clampDay(prefsForm.postWithdrawalDay),
      pushEnabled: !!prefsForm.pushEnabled,
      emailEnabled: !!prefsForm.emailEnabled,
    };

    if (prefs.notificationEnabled && prefs.emailEnabled && !account.email) {
      toast.error(t('objectives_noEmailConfigured'));
      return;
    }

    let pushEnabled = !!prefs.pushEnabled;

    if (prefs.notificationEnabled && pushEnabled) {
      if ('Notification' in window) {
        if (Notification.permission === 'default') {
          try {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
              toast.warning(t('objectives_notificationDenied'));
              pushEnabled = false;
            }
          } catch (e) {
            pushEnabled = false;
          }
        } else if (Notification.permission !== 'granted') {
          toast.warning(t('objectives_notificationDenied'));
          pushEnabled = false;
        }
      }
      if (pushEnabled) {
        if (import.meta.env.PROD) {
          try {
            await subscribeToPush();
          } catch (err) {
            console.warn('Push subscribe failed:', err);
            toast.warning(t('objectives_pushError'));
          }
        } else {
          toast.info(t('objectives_pushDevOnly'));
        }
      }
    }

    if ((!prefs.notificationEnabled || !pushEnabled) && import.meta.env.PROD) {
      await unsubscribeFromPush();
    }

    dispatch(updateUserPreferencesRequest({
      pref: { objectives: { ...prefs, pushEnabled } },
    }));
    toast.success(t('objectives_prefsSaved'));
  };

  const handleSaveEntry = () => {
    const year = Number(form.year);
    if (!Number.isFinite(year) || year <= 0) {
      toast.error(t('objectives_yearRequired'));
      return;
    }
    const monthNumber = form.monthNumber ? Number(form.monthNumber) : null;
    const beforeValue = parseFieldValue(form.actual7);
    const afterValue = parseFieldValue(form.actual10);
    const numBefore = toNumber(beforeValue);
    const numAfter = toNumber(afterValue);
    const computedFe = (numBefore !== null && numAfter !== null) ? numAfter - numBefore : null;
    const payload = {
      year,
      month: monthNumber ? t(`month_${monthNumber}`) : '',
      monthNumber,
      objective: parseFieldValue(form.objective),
      actual7: beforeValue,
      actual10: afterValue,
      fe: computedFe,
      la: parseFieldValue(form.la),
      cash: parseFieldValue(form.cash),
      note1: form.note1 || '',
      note2: form.note2 || '',
      note: form.note || '',
    };

    if (editingEntry?._id) {
      dispatch(updateTotaleObbRequest({ entryId: editingEntry._id, entryData: payload }));
    } else {
      dispatch(createTotaleObbRequest(payload));
    }
    if (String(year) !== String(selectedYear)) setSelectedYear(String(year));
    toast.success(autoFilledAfter ? t('objectives_savedWithStats') : t('objectives_saved'));
    closeModal();
  };

  const formStatsAfter = statsBalanceFor(form.year, form.monthNumber);
  const computedFePreview = (() => {
    const after = toNumber(parseFieldValue(form.actual10));
    const before = toNumber(parseFieldValue(form.actual7));
    if (after === null || before === null) return '';
    return `${after - before}`;
  })();

  const chartRows = rows.filter((row) => toNumber(row.objective) !== null || toNumber(row.actual10) !== null);

  const chartData = {
    labels: chartRows.map((row) => monthLabelOf(row)),
    datasets: [
      {
        label: t('objectives_objective'),
        data: chartRows.map((row) => toNumber(row.objective)),
        backgroundColor: chartTheme.leftover,
        borderRadius: 6,
      },
      {
        label: t('objectives_actualAfterShort'),
        data: chartRows.map((row) => toNumber(row.actual10)),
        backgroundColor: chartTheme.income,
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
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

  return (
    <Container fluid className="dashboard-page has-fab px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-3">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-1">
                  <FontAwesomeIcon icon={faChartLine} className="me-2" />
                  {t('objectives_title')}
                </h1>
                <p className="text-muted mb-0">{t('objectives_subtitle')}</p>
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2">
                {years.length > 0 && (
                  <div className="d-flex align-items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-light btn-sm"
                      onClick={() => goYear(1)}
                      disabled={yearIndex >= years.length - 1}
                      aria-label={t('previousYear')}
                    >
                      <FontAwesomeIcon icon={faChevronLeft} />
                    </button>
                    <select
                      className="form-select"
                      style={{ width: 120 }}
                      value={selectedYear || ''}
                      onChange={(e) => setSelectedYear(e.target.value)}
                    >
                      {years.map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-light btn-sm"
                      onClick={() => goYear(-1)}
                      disabled={yearIndex <= 0}
                      aria-label={t('nextYear')}
                    >
                      <FontAwesomeIcon icon={faChevronRight} />
                    </button>
                    <ResetFiltersButton
                      onClick={() => {
                        const currentYear = new Date().getFullYear();
                        setSelectedYear(
                          years.includes(currentYear)
                            ? String(currentYear)
                            : (years.length ? String(years[0]) : String(currentYear))
                        );
                      }}
                    />
                  </div>
                )}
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
                    <FontAwesomeIcon icon={faBullseye} className="me-2 text-primary" />
                    {t('objectives_goalsTitle')}
                  </h5>
                  <p className="text-muted small mb-0">{t('objectives_goalsSubtitle')}</p>
                </div>
                <Button color="primary" className="btn-custom" onClick={openNewGoal}>
                  <FontAwesomeIcon icon={faPlus} className="me-2" />
                  {t('objectives_goalsAdd')}
                </Button>
              </div>

              {goalsDataLoading ? (
                <LoadingBlock minHeight={220} />
              ) : (
                <>
              <Row className="g-3 align-items-stretch">
                <Col lg={4} md={12}>
                  <div className="d-flex align-items-center gap-3 p-3 rounded bg-light h-100">
                    <div className="goal-donut-wrap" style={{ width: 150, height: 150, flexShrink: 0 }}>
                      <Doughnut data={overallDonutData} options={overallDonutOptions} />
                      <div className="goal-donut-center">
                        <div className="goal-donut-pct">{goalAllocatedPct.toFixed(0)}%</div>
                        <div className="goal-donut-caption">{t('objectives_goalsInGoals')}</div>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="small text-muted">{t('objectives_goalsOverall')}</div>
                      <div className="h5 fw-bold mb-1">
                        {t('objectives_goalsCount', { count: goals.length })}
                      </div>
                      <small className="text-muted d-block">{t('objectives_goalsOverallHint')}</small>
                    </div>
                  </div>
                </Col>
                <Col lg={8} md={12}>
                  <Row className="g-3 h-100">
                    <Col md={4} xs={12}>
                      <div className="p-3 rounded bg-light h-100">
                        <div className="d-flex justify-content-between align-items-start">
                          <span className="small text-muted">{t('objectives_goalsTotalBalance')}</span>
                          <FontAwesomeIcon icon={faWallet} className="text-primary" />
                        </div>
                        <div className={`h4 fw-bold mb-0 mt-2 ${totalBalance < 0 ? 'text-danger' : ''}`}>
                          {formatMoney(totalBalance, currency)}
                        </div>
                      </div>
                    </Col>
                    <Col md={4} xs={12}>
                      <div className="p-3 rounded bg-light h-100">
                        <div className="d-flex justify-content-between align-items-start">
                          <span className="small text-muted">{t('objectives_goalsAllocated')}</span>
                          <FontAwesomeIcon icon={faCoins} className="text-primary" />
                        </div>
                        <div className="h4 fw-bold mb-0 mt-2 text-primary">
                          {formatMoney(goalsSummary.allocatedTotal, currency)}
                        </div>
                      </div>
                    </Col>
                    <Col md={4} xs={12}>
                      <div className="p-3 rounded bg-light h-100">
                        <div className="d-flex justify-content-between align-items-start">
                          <span className="small text-muted">{t('objectives_goalsAvailable')}</span>
                          <FontAwesomeIcon
                            icon={faPiggyBank}
                            className={goalsSummary.availableTotal < 0 ? 'text-danger' : 'text-success'}
                          />
                        </div>
                        <div className={`h4 fw-bold mb-0 mt-2 ${goalsSummary.availableTotal < 0 ? 'text-danger' : 'text-success'}`}>
                          {formatMoney(goalsSummary.availableTotal, currency)}
                        </div>
                      </div>
                    </Col>
                  </Row>
                </Col>
              </Row>

              {goals.length === 0 ? (
                <div className="text-center text-muted border rounded mt-3 p-4">
                  <p className="mb-2">{t('objectives_goalsEmpty')}</p>
                  <Button color="light" size="sm" onClick={openNewGoal}>
                    <FontAwesomeIcon icon={faPlus} className="me-2" />
                    {t('objectives_goalsAdd')}
                  </Button>
                </div>
              ) : (
                <Row className="g-3 mt-1">
                  {goals.map((goal) => {
                    const donut = buildGoalDonut(goal);
                    const goalAllocations = (Array.isArray(goal.allocations) ? goal.allocations : [])
                      .filter((allocation) => (Number(allocation.amount) || 0) > 0);
                    const reached = donut.target > 0 && donut.allocated >= donut.target;
                    return (
                      <Col xl={3} lg={4} md={6} xs={12} key={goal._id}>
                        <div className="p-3 rounded border bg-light h-100 d-flex flex-column">
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <div className="d-flex align-items-center gap-2 min-w-0">
                              <span
                                className="rounded-circle flex-shrink-0"
                                style={{
                                  width: 12,
                                  height: 12,
                                  backgroundColor: goal.color || '#3B82F6',
                                }}
                              />
                              <h6 className="fw-bold mb-0 text-truncate" title={goal.name}>{goal.name}</h6>
                            </div>
                            <div className="d-inline-flex align-items-center gap-1 flex-shrink-0">
                              <Button
                                size="sm"
                                color="light"
                                onClick={() => openEditGoal(goal)}
                                title={t('edit')}
                                aria-label={t('edit')}
                              >
                                <FontAwesomeIcon icon={faPenToSquare} />
                              </Button>
                              <ConfirmDeleteButton
                                deleteFunction={deleteGoalRequest}
                                data={goal._id}
                                afterDelete={() => toast.success(t('objectives_goalsDeleted'))}
                              />
                            </div>
                          </div>

                          {goal.note && (
                            <small className="text-muted d-block mb-2">{goal.note}</small>
                          )}

                          <div className="goal-donut-wrap mx-auto my-2" style={{ width: 170, height: 170 }}>
                            <Doughnut data={donut.data} options={overallDonutOptions} />
                            <div className="goal-donut-center">
                              <div className="goal-donut-pct">{donut.pct.toFixed(0)}%</div>
                              <div className="goal-donut-caption">
                                {formatMoney(donut.allocated, currency)}
                              </div>
                            </div>
                          </div>

                          <div className="d-flex justify-content-between small mt-1">
                            <span className="text-muted">{t('objectives_goalsTarget')}</span>
                            <span className="fw-semibold">{formatMoney(donut.target, currency)}</span>
                          </div>
                          <div className="d-flex justify-content-between small">
                            <span className="text-muted">{t('objectives_goalsRemainingToTarget')}</span>
                            <span className={`fw-semibold ${reached ? 'text-success' : ''}`}>
                              {formatMoney(donut.stillNeeded, currency)}
                            </span>
                          </div>
                          {reached && (
                            <span className="badge bg-success align-self-start mt-2">
                              {t('objectives_goalsReached')}
                            </span>
                          )}

                          <div className="mt-3 pt-2 border-top">
                            <div className="small text-muted mb-1">{t('objectives_goalsAllocations')}</div>
                            {goalAllocations.length === 0 ? (
                              <small className="text-muted">{t('objectives_goalsNoAllocation')}</small>
                            ) : (
                              goalAllocations.map((allocation) => (
                                <div
                                  key={String(allocation.accountId)}
                                  className="d-flex justify-content-between small gap-2"
                                >
                                  <span className="text-truncate">
                                    {accountNameOf(allocation.accountId)}
                                  </span>
                                  <span className="fw-semibold flex-shrink-0">
                                    {formatMoney(Number(allocation.amount) || 0, currency)}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </Col>
                    );
                  })}
                </Row>
              )}
                </>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-card border-0 shadow-sm">
            <CardBody className="p-4">
              <h5 className="fw-bold mb-3">
                <FontAwesomeIcon icon={faBell} className="me-2 text-primary" />
                {t('objectives_prefsTitle')}
              </h5>
              <Row className="g-3 align-items-end">
                <Col xl={3} md={6} xs={12}>
                  <FormGroup switch className="mb-0">
                    <Input
                      type="switch"
                      id="objectiveNotificationSwitch"
                      checked={prefsForm.notificationEnabled}
                      onChange={(e) => setPrefsForm({ ...prefsForm, notificationEnabled: e.target.checked })}
                    />
                    <Label check htmlFor="objectiveNotificationSwitch">
                      {t('objectives_notificationEnabled')}
                    </Label>
                  </FormGroup>
                </Col>
                <Col xl={2} md={6} xs={4}>
                  <Label>{t('objectives_notificationDay')}</Label>
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    value={prefsForm.notificationDay}
                    onChange={(e) => setPrefsForm({ ...prefsForm, notificationDay: e.target.value })}
                  />
                </Col>
                <Col xl={2} md={6} xs={4}>
                  <Label>{t('objectives_preWithdrawalDay')}</Label>
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    value={prefsForm.preWithdrawalDay}
                    onChange={(e) => setPrefsForm({ ...prefsForm, preWithdrawalDay: e.target.value })}
                  />
                </Col>
                <Col xl={2} md={6} xs={4}>
                  <Label>{t('objectives_postWithdrawalDay')}</Label>
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    value={prefsForm.postWithdrawalDay}
                    onChange={(e) => setPrefsForm({ ...prefsForm, postWithdrawalDay: e.target.value })}
                  />
                </Col>
                <Col xl={3} md={6} xs={12}>
                  <Button color="primary" disabled={loadingPref} onClick={handleSavePrefs} className="w-100">
                    {loadingPref ? <Spinner size="sm" /> : t('save')}
                  </Button>
                </Col>
              </Row>

              <Row className="g-3 mt-1 align-items-start">
                <Col md={4} xs={12}>
                  <FormGroup switch className="mb-0">
                    <Input
                      type="switch"
                      id="objectivePushSwitch"
                      checked={prefsForm.pushEnabled}
                      disabled={!prefsForm.notificationEnabled}
                      onChange={(e) => setPrefsForm({ ...prefsForm, pushEnabled: e.target.checked })}
                    />
                    <Label check htmlFor="objectivePushSwitch">
                      {t('objectives_channelPush')}
                    </Label>
                  </FormGroup>
                  <small className="text-muted d-block">{t('objectives_channelPushHelp')}</small>
                </Col>
                <Col md={4} xs={12}>
                  <FormGroup switch className="mb-0">
                    <Input
                      type="switch"
                      id="objectiveEmailSwitch"
                      checked={prefsForm.emailEnabled}
                      disabled={!prefsForm.notificationEnabled || !account.email}
                      onChange={(e) => setPrefsForm({ ...prefsForm, emailEnabled: e.target.checked })}
                    />
                    <Label check htmlFor="objectiveEmailSwitch">
                      {t('objectives_channelEmail')}
                    </Label>
                  </FormGroup>
                  <small className="text-muted d-block">
                    {account.email
                      ? t('objectives_channelEmailHelp', { email: account.email })
                      : t('objectives_noEmailConfigured')}
                  </small>
                </Col>
                <Col md={4} xs={12}>
                  <div className="alert mb-0 py-2 px-3 small">
                    {t('objectives_rgpdNote')}
                  </div>
                </Col>
              </Row>

              <small className="text-muted d-block mt-2">
                {t('objectives_prefsHelp', { day: prefsForm.notificationDay })}
              </small>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {loading && entries.length === 0 ? (
        <div className="d-flex justify-content-center py-5">
          <Spinner />
        </div>
      ) : entries.length === 0 ? (
        <Card className="dashboard-card border-0 shadow-sm">
          <CardBody className="p-5 text-center text-muted">
            <p className="mb-3">{t('objectives_empty')}</p>
            <Button color="primary" className="btn-custom" onClick={openNewEntry}>
              <FontAwesomeIcon icon={faPlus} className="me-2" />
              {t('objectives_addEntry')}
            </Button>
          </CardBody>
        </Card>
      ) : (
        <>
          <Row className="g-3 mb-4">
            <Col xl={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <div className="small text-muted">{t('objectives_avgObjective')}</div>
                  <div className="h4 fw-bold mb-0 mt-2">
                    {summary.avgObjective !== null ? formatMoney(summary.avgObjective, currency) : '—'}
                  </div>
                </CardBody>
              </Card>
            </Col>
            <Col xl={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <div className="small text-muted">{t('objectives_avgActual10')}</div>
                  <div className="h4 fw-bold mb-0 mt-2 text-success">
                    {summary.avgActual10 !== null ? formatMoney(summary.avgActual10, currency) : '—'}
                  </div>
                </CardBody>
              </Card>
            </Col>
            <Col xl={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <div className="small text-muted">{t('objectives_avgGap')}</div>
                  <div className={`h4 fw-bold mb-0 mt-2 ${summary.avgGap !== null && summary.avgGap >= 0 ? 'text-success' : 'text-danger'}`}>
                    {summary.avgGap !== null
                      ? `${summary.avgGap >= 0 ? '+' : ''}${formatMoney(summary.avgGap, currency)}`
                      : '—'}
                  </div>
                </CardBody>
              </Card>
            </Col>
            <Col xl={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <div className="small text-muted">{t('objectives_monthsCount')}</div>
                  <div className="h4 fw-bold mb-0 mt-2 d-flex align-items-center gap-2">
                    <FontAwesomeIcon icon={faCalendarDays} className="text-primary" />
                    {summary.trackedMonths}
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>

          <Row className="g-3 mb-4">
            <Col xs={12}>
              <Card className="dashboard-card border-0 shadow-sm">
                <CardBody className="p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                    <h5 className="fw-bold mb-0">{t('objectives_chartTitle')} {selectedYear}</h5>
                    <small className="text-muted">{t('objectives_chartHint')}</small>
                  </div>
                  {chartRows.length > 0 ? (
                    <div style={{ height: 300 }}>
                      <Bar data={chartData} options={chartOptions} />
                    </div>
                  ) : (
                    <p className="text-muted mb-0 text-center py-4">{t('objectives_noChartData')}</p>
                  )}
                </CardBody>
              </Card>
            </Col>
          </Row>

          <Row className="g-3">
            <Col xs={12}>
              <Card className="dashboard-card border-0 shadow-sm">
                <CardBody className="p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <h5 className="fw-bold mb-0">{t('objectives_tableTitle')} {selectedYear}</h5>
                    <Button color="primary" className="btn-custom" onClick={openNewEntry}>
                      <FontAwesomeIcon icon={faPlus} className="me-2" />
                      {t('objectives_addEntry')}
                    </Button>
                  </div>
                  {selectedIds.length > 0 && (
                    <div className="bulkBar d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 mb-3 rounded">
                      <span className="fw-semibold small">
                        {t('bulk_selected_count', { count: selectedIds.length })}
                      </span>
                      <div className="d-flex flex-wrap align-items-center gap-2">
                        <Button size="sm" color="light" onClick={() => setSelectedIds([])}>
                          {t('clear_selection')}
                        </Button>
                        <DeleteDropDown
                          direction="up"
                          buttonColor="danger"
                          label={t('bulk_delete_selected', { count: selectedIds.length })}
                          deleteFunction={bulkDeleteTotaleObbRequest}
                          data={selectedIds}
                          isOpen={bulkDeleteOpen}
                          toggle={() => setBulkDeleteOpen((prev) => !prev)}
                          afterDelete={() => { setSelectedIds([]); setBulkDeleteOpen(false); }}
                        />
                      </div>
                    </div>
                  )}
                  <div className="table-responsive table-scroll-wide">
                    <table className="table align-middle mb-0">
                      <thead>
                        <tr>
                          <th className="select-col rounded-start">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={allPageSelected}
                              onChange={toggleSelectPage}
                              aria-label={t('select_all_page')}
                            />
                          </th>
                          <th>{t('stats_colMonth')}</th>
                          <th className="text-end">{t('objectives_objective')}</th>
                          <th className="text-end">{t('objectives_actualBeforeLabel', { day: preWithdrawalDay })}</th>
                          <th className="text-end">{t('objectives_actualAfterLabel', { day: postWithdrawalDay })}</th>
                          <th className="text-end">{t('objectives_feFormula')}</th>
                          <th className="text-end">{t('objectives_savings')}</th>
                          <th className="text-end">{t('objectives_cash')}</th>
                          <th className="text-center">{t('objectives_status')}</th>
                          <th>{t('objectives_notes')}</th>
                          <th className="text-end">{t('actions')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagedRows.length === 0 && (
                          <tr>
                            <td colSpan={11} className="text-center text-muted py-4">
                              {t('objectives_noYearRows')}
                            </td>
                          </tr>
                        )}
                        {pagedRows.map((row) => {
                          const objective = toNumber(row.objective);
                          const actual10 = toNumber(row.actual10);
                          const hasBoth = objective !== null && actual10 !== null;
                          const reached = hasBoth && actual10 >= objective;
                          const notes = notesOf(row);
                          return (
                            <tr key={row._id}>
                              <td className="select-col">
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  checked={selectedSet.has(String(row._id))}
                                  onChange={() => toggleSelectRow(row._id)}
                                  aria-label={t('select_row')}
                                />
                              </td>
                              <td className="fw-semibold">{monthLabelOf(row)}</td>
                              <td className="text-end">{displayValue(row.objective)}</td>
                              <td className="text-end">{displayValue(row.actual7)}</td>
                              <td
                                className={`text-end fw-semibold ${hasBoth ? (reached ? 'text-success' : 'text-danger') : ''}`}
                                title={t('objectives_actualAfterStaticHint')}
                              >
                                {displayValue(row.actual10)}
                              </td>
                              <td className="text-end">{displayFe(row)}</td>
                              <td className="text-end">{displayValue(row.la)}</td>
                              <td className="text-end">{displayValue(row.cash)}</td>
                              <td className="text-center">
                                {hasBoth ? (
                                  reached
                                    ? <span className="badge bg-success">{t('objectives_statusReached')}</span>
                                    : <span className="badge bg-danger">{t('objectives_statusMissed')}</span>
                                ) : (
                                  <span className="text-muted">—</span>
                                )}
                              </td>
                              <td style={{ minWidth: 200 }}>
                                {notes ? <small>{notes}</small> : <span className="text-muted">—</span>}
                              </td>
                              <td className="text-end">
                                <div className="d-inline-flex align-items-center gap-1">
                                  <Button
                                    size="sm"
                                    color="light"
                                    onClick={() => openEditEntry(row)}
                                    title={t('edit')}
                                    aria-label={t('edit')}
                                  >
                                    <FontAwesomeIcon icon={faPenToSquare} />
                                  </Button>
                                  <ConfirmDeleteButton
                                    deleteFunction={deleteTotaleObbRequest}
                                    data={row._id}
                                    afterDelete={() => setSelectedIds((prev) => prev.filter((id) => String(id) !== String(row._id)))}
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <Pagination
                    pageIndex={pageIndex}
                    pageCount={pageCount}
                    totalItems={rows.length}
                    pageSize={pageSize}
                    onPageChange={setPageIndex}
                    onPageSizeChange={(size) => { setPageSize(size); setPageIndex(0); }}
                  />
                </CardBody>
              </Card>
            </Col>
          </Row>
        </>
      )}

      <FloatingActionMenu
        items={[
          { key: 'add-goal', label: t('objectives_goalsAdd'), icon: faBullseye, onClick: openNewGoal },
          { key: 'add-entry', label: t('objectives_addEntry'), icon: faPlus, onClick: openNewEntry },
        ]}
      />

      <Modal isOpen={modalOpen} toggle={closeModal} size="xl">
        <ModalHeader toggle={closeModal}>
          {editingEntry?._id ? t('objectives_editEntry') : t('objectives_addEntry')}
        </ModalHeader>
        <ModalBody>
          <div className="row">
            <FormGroup className="col-md-6">
              <Label>{t('objectives_year')} *</Label>
              <Input
                type="number"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
              />
            </FormGroup>
            <FormGroup className="col-md-6">
              <Label>{t('objectives_month')}</Label>
              <Input
                type="select"
                value={form.monthNumber}
                onChange={(e) => setForm({ ...form, monthNumber: e.target.value })}
              >
                <option value="">{t('objectives_noMonth')}</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                  <option key={month} value={month}>{t(`month_${month}`)}</option>
                ))}
              </Input>
            </FormGroup>
          </div>
          <div className="row">
            <FormGroup className="col-md-4">
              <Label>{t('objectives_objective')}</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={form.objective}
                onChange={(e) => setForm({ ...form, objective: e.target.value })}
              />
            </FormGroup>
            <FormGroup className="col-md-4">
              <Label>{t('objectives_actualBeforeLabel', { day: preWithdrawalDay })}</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={form.actual7}
                onChange={(e) => setForm({ ...form, actual7: e.target.value })}
              />
            </FormGroup>
            <FormGroup className="col-md-4">
              <Label>{t('objectives_actualAfterLabel', { day: postWithdrawalDay })}</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={form.actual10}
                onChange={(e) => setForm({ ...form, actual10: e.target.value, })}
              />
              {formStatsAfter && (
                <div className="d-flex flex-wrap flex-column gap-1 mt-1">
                  <small className="text-muted">
                    {t('objectives_statsBalanceHint', {
                      date: formStatsAfter.date,
                      amount: formatMoney(formStatsAfter.value, currency),
                    })}
                  </small>
                  <Button
                    type="button"
                    size="sm"
                    color="light"
                    className="align-self-start"
                    onClick={() => {
                      setForm({ ...form, actual10: String(formStatsAfter.value) });
                      setAutoFilledAfter(true);
                    }}
                  >
                    {t('objectives_useStatsBalance')}
                  </Button>
                </div>
              )}
            </FormGroup>
          </div>
          <div className="row">
            <FormGroup className="col-md-4">
              <Label>{t('objectives_feFormula')}</Label>
              <Input
                type="text"
                value={computedFePreview === '' ? '—' : formatMoney(Number(computedFePreview), currency)}
                readOnly
                disabled
              />
              <small className="text-muted">{t('objectives_feHint')}</small>
            </FormGroup>
            <FormGroup className="col-md-4">
              <Label>{t('objectives_savings')}</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={form.la}
                onChange={(e) => setForm({ ...form, la: e.target.value })}
              />
            </FormGroup>
            <FormGroup className="col-md-4">
              <Label>{t('objectives_cash')}</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={form.cash}
                onChange={(e) => setForm({ ...form, cash: e.target.value })}
              />
            </FormGroup>
          </div>
          <FormGroup>
            <Label>{t('objectives_note1')}</Label>
            <Input
              type="text"
              value={form.note1}
              onChange={(e) => setForm({ ...form, note1: e.target.value })}
            />
          </FormGroup>
          <FormGroup>
            <Label>{t('objectives_note2')}</Label>
            <Input
              type="text"
              value={form.note2}
              onChange={(e) => setForm({ ...form, note2: e.target.value })}
            />
          </FormGroup>
          <FormGroup>
            <Label>{t('objectives_note')}</Label>
            <Input
              type="textarea"
              rows={2}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </FormGroup>
          <CollapsibleSection
            title={t('objectives_accountsSummary')}
            icon={faWallet}
            isOpen={accountsSummaryOpen}
            className="p-3 rounded border bg-light mt-3"
          >
            {activeAccounts.length === 0 ? (
              <p className="text-muted small mb-0">{t('objectives_accountsSummaryEmpty')}</p>
            ) : (
              <div className="d-flex flex-row gap-2 flex-wrap w-100">
                {activeAccounts.map((account) => {
                  const balance = balances[account._id] || 0;
                  const color = account.color || '#3B82F6';
                  return (
                    <Col
                      key={account._id}
                      lg={3} md={4} sm={6} xs={12}
                      className="p-2 rounded border bg-light"
                      style={{ borderLeft: `4px solid ${color}` }}
                    >
                      <div className="d-flex align-items-center gap-2">
                        <span
                          className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                          style={{ width: 28, height: 28, backgroundColor: color, color: '#fff', fontSize: '0.75rem' }}
                        >
                          <FontAwesomeIcon icon={accountIconFor(account.type)} />
                        </span>
                        <span className="fw-semibold small text-truncate" title={account.name}>
                          {account.name}
                        </span>
                      </div>
                      <div className={`fw-bold mt-2 ${balance < 0 ? 'text-danger' : ''}`}>
                        {formatMoney(balance, currency)}
                      </div>
                    </Col>
                  );
                })}
              </div>
            )}
          </CollapsibleSection>
        </ModalBody>
        <ModalFooter className="d-flex justify-content-between">
          <div>
            {editingEntry?._id && (
              <DeleteDropDown
                direction="up"
                deleteFunction={deleteTotaleObbRequest}
                data={editingEntry._id}
                isOpen={isDeleteOpen}
                toggle={() => setIsDeleteOpen((prev) => !prev)}
                afterDelete={() => {
                  setSelectedIds((prev) => prev.filter((id) => String(id) !== String(editingEntry?._id)));
                  closeModal();
                  toast.success(t('objectives_deleted'));
                }}
              />
            )}
          </div>
          <div className="d-flex gap-2">
            <Button color="secondary" onClick={closeModal}>{t('cancel')}</Button>
            <Button color="primary" disabled={saving} onClick={handleSaveEntry}>{t('save')}</Button>
          </div>
        </ModalFooter>
      </Modal>

      <GoalModal isOpen={goalModalOpen} toggle={closeGoalModal} goal={editingGoal} />
    </Container>
  );
}
