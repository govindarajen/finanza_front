import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import { toast } from 'react-toastify';
import {
  Container, Row, Col, Card, CardBody, Button, Input, Spinner,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faArrowTrendUp, faArrowTrendDown, faScaleBalanced,
  faPenToSquare, faChevronLeft, faChevronRight, faCirclePlay, faCalendarDays,
  faFilter, faArrowRightArrowLeft, faCircleInfo, faReceipt,
} from '@fortawesome/free-solid-svg-icons';

import RecurringModal from '../../components/Modals/RecurringModal';
import ManualChargeModal from '../../components/Modals/ManualChargeModal';
import FloatingActionMenu from '../../components/ui/FloatingActionMenu';
import TableList from '../../components/ui/tables/TableList';
import MonthPicker from '../../components/ui/MonthPicker';
import ConfirmDeleteButton from '../../components/ui/ConfirmDeleteButton';
import ConfirmActionDropdown from '../../components/ui/ConfirmActionDropdown';
import ResetFiltersButton from '../../components/ui/ResetFiltersButton';
import LoadingBlock from '../../components/ui/LoadingBlock';
import { getAllAccountsRequest } from '../../redux/accounts/accountsReducer';
import { getAllCategoriesRequest } from '../../redux/categories/categoriesReducer';
import {
  getAllRecurringRequest, updateRecurringRequest, deleteRecurringRequest,
  applyRecurringRequest, applyRecurringRuleRequest, clearRecurringApplied, clearRecurringError,
} from '../../redux/recurring/recurringReducer';
import { getProfileRequest } from '../../redux/profile/profileReducer';
import {
  getAllManualChargesRequest,
  deleteManualChargeRequest,
  generateManualChargeRequest,
  clearManualChargeGenerated,
  clearManualChargesError,
} from '../../redux/manualCharges/manualChargesReducer';
import { getAllTransactionsRequest } from '../../redux/transactions/transactionsReducer';
import { dictionary } from '../../helpers/dictionary';
import {
  formatMoney, getMonthlyFixedTotals, occurrencesInBudgetMonth, monthOf, monthLabel,
  prevMonth, todayStr, dateInMonth, monthRange, budgetPeriodLabel,
} from '../../helpers/finance';

export default function RecurringPage() {
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();

  const { accounts } = useSelector((state) => state.accounts.value);
  const accountsLoading = useSelector((state) => state.accounts.loading);
  const { categories } = useSelector((state) => state.categories.value);
  const categoriesLoading = useSelector((state) => state.categories.loading);
  const { recurring } = useSelector((state) => state.recurring.value);
  const {
    loading: recurringLoading, applying, applyingRuleId, lastApplied, error,
  } = useSelector((state) => state.recurring);
  const { transactions } = useSelector((state) => state.transactions.value);
  const { manualCharges } = useSelector((state) => state.manualCharges.value);
  const {
    loading: manualChargesLoading,
    generatingId,
    lastGenerated,
    error: manualChargesError,
  } = useSelector((state) => state.manualCharges);
  const { profile } = useSelector((state) => state.profile.value);
  const currency = profile?.currency || 'EUR';
  const loading = accountsLoading || categoriesLoading || recurringLoading || manualChargesLoading;

  const salaryDay = Number(profile?.salaryDay) || 1;
  const currentBudgetMonth = monthOf(todayStr(), salaryDay);
  const [selectedMonth, setSelectedMonth] = useState(currentBudgetMonth);
  const monthTouchedRef = useRef(false);
  const [accountFilter, setAccountFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [defaultType, setDefaultType] = useState('expense');
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [editingManualCharge, setEditingManualCharge] = useState(null);
  const [manualDefaultType, setManualDefaultType] = useState('expense');

  useEffect(() => {
    if (!monthTouchedRef.current) setSelectedMonth(currentBudgetMonth);
  }, [currentBudgetMonth]);

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllAccountsRequest());
    dispatch(getAllCategoriesRequest());
    dispatch(getAllRecurringRequest());
    dispatch(getAllTransactionsRequest());
    dispatch(getAllManualChargesRequest());
  }, [dispatch]);

  useEffect(() => {
    if (!lastApplied) return;
    if (lastApplied.ruleId) {
      toast.success(t(lastApplied.force ? 'recurring_ruleRegeneratedCount' : 'recurring_ruleAppliedCount', {
        count: lastApplied.created,
      }));
    } else {
      toast.success(t('recurring_appliedCount', { count: lastApplied.created }));
    }
    dispatch(clearRecurringApplied());
  }, [lastApplied, dispatch, t]);

  useEffect(() => {
    if (!error) return;
    toast.error(error);
    dispatch(clearRecurringError());
  }, [error, dispatch]);

  useEffect(() => {
    if (!lastGenerated) return;
    toast.success(t('manualCharges_generated', {
      label: lastGenerated.label,
      amount: formatMoney(lastGenerated.amount, currency),
    }));
    dispatch(clearManualChargeGenerated());
  }, [lastGenerated, dispatch, t, currency]);

  useEffect(() => {
    if (!manualChargesError) return;
    toast.error(manualChargesError);
    dispatch(clearManualChargesError());
  }, [manualChargesError, dispatch]);

  useEffect(() => {
    if (accountFilter !== 'all' && accounts.length > 0 && !accounts.some((account) => account._id === accountFilter)) {
      setAccountFilter('all');
    }
  }, [accounts, accountFilter]);

  const filteredRecurring = useMemo(() => (
    accountFilter === 'all'
      ? recurring
      : recurring.filter((rule) => (
        rule.accountId === accountFilter || rule.toAccountId === accountFilter
      ))
  ), [recurring, accountFilter]);

  const generatedKeys = useMemo(() => {
    const set = new Set();
    transactions.forEach((tx) => {
      if (tx.recurringId && tx.date) {
        set.add(`${tx.recurringId}|${String(tx.date).slice(0, 10)}`);
      }
    });
    return set;
  }, [transactions]);

  // Include the per-month generated flag on each rule so table cells refresh
  // whenever transactions are generated/deleted.
  const rulesWithGeneration = useMemo(() => (
    filteredRecurring.map((rule) => {
      const dates = occurrencesInBudgetMonth(rule, selectedMonth, salaryDay);
      const alreadyGenerated = dates.length > 0
        && dates.every((date) => generatedKeys.has(`${rule._id}|${date}`));
      return { ...rule, _alreadyGenerated: alreadyGenerated };
    })
  ), [filteredRecurring, selectedMonth, generatedKeys, salaryDay]);

  const fixed = useMemo(
    () => getMonthlyFixedTotals(filteredRecurring, selectedMonth, salaryDay),
    [filteredRecurring, selectedMonth, salaryDay]
  );
  const { incomeRules, expenseRules, transferRules } = useMemo(() => {
    const income = [];
    const expense = [];
    const transfer = [];
    rulesWithGeneration.forEach((rule) => {
      if (rule.type === 'income') income.push(rule);
      else if (rule.type === 'expense') expense.push(rule);
      else if (rule.type === 'transfer') transfer.push(rule);
    });
    return { incomeRules: income, expenseRules: expense, transferRules: transfer };
  }, [rulesWithGeneration]);

  const accountsByType = dictionary.accountTypes
    .map((type) => ({
      ...type,
      accounts: accounts.filter((account) => !account.isArchived && account.type === type.value),
    }))
    .filter((group) => group.accounts.length > 0);

  const accountName = (id) => accounts.find((account) => account._id === id)?.name || t('noneAccount');
  const categoryName = (id) => categories.find((category) => category._id === id)?.name || t('noneCategory');
  const frequencyLabel = (value) => {
    const found = dictionary.frequencies.find((item) => item.value === value);
    return found ? t(found.labelKey) : value;
  };

  const openNew = (type) => {
    setEditingRule(null);
    setDefaultType(type);
    setModalOpen(true);
  };

  const openEdit = (rule) => {
    setEditingRule(rule);
    setDefaultType(rule.type);
    setModalOpen(true);
  };

  const openNewManualCharge = (type = 'expense') => {
    setEditingManualCharge(null);
    setManualDefaultType(type);
    setManualModalOpen(true);
  };

  const openEditManualCharge = (charge) => {
    setEditingManualCharge(charge);
    setManualDefaultType(charge.type === 'income' ? 'income' : 'expense');
    setManualModalOpen(true);
  };

  const closeManualChargeModal = () => {
    setManualModalOpen(false);
    setEditingManualCharge(null);
  };

  const handleGenerateManualCharge = (charge) => {
    const today = todayStr();
    if (selectedMonth === currentBudgetMonth) {
      dispatch(generateManualChargeRequest({ chargeId: charge._id, date: today }));
      return;
    }
    const range = monthRange(selectedMonth, salaryDay);
    const date = range?.startDate || dateInMonth(
      Number(selectedMonth.slice(0, 4)),
      Number(selectedMonth.slice(5, 7)),
      new Date().getDate()
    );
    dispatch(generateManualChargeRequest({ chargeId: charge._id, date }));
  };

  const toggleActive = (rule) => {
    dispatch(updateRecurringRequest({
      recurringId: rule._id,
      recurringData: { active: !(rule.active !== false) },
    }));
  };

  const handleApply = () => {
    dispatch(applyRecurringRequest({ month: selectedMonth, startDay: salaryDay }));
  };

  const handleApplyRule = (rule, force = false, useToday = false) => {
    dispatch(applyRecurringRuleRequest({
      ruleId: rule._id,
      month: selectedMonth,
      force,
      useToday,
      today: todayStr(),
      startDay: salaryDay,
    }));
  };

  const occurrenceCell = (rule) => {
    const dates = occurrencesInBudgetMonth(rule, selectedMonth, salaryDay);
    const isTransfer = rule.type === 'transfer';
    const basePillClass = rule.type === 'income' ? 'income' : isTransfer ? 'transfer' : 'expense';
    const today = todayStr();
    const locale = (i18n.language || 'fr').startsWith('en') ? 'en' : 'fr';

    const labelFor = (passed) => {
      if (rule.type === 'income') {
        return passed ? t('recurring_receivedPastOn') : t('recurring_receivedOn');
      }
      if (isTransfer) {
        return passed ? t('recurring_transferredOn') : t('recurring_transferOn');
      }
      return passed ? t('recurring_debitedOn') : t('recurring_debitOn');
    };

    return dates.length > 0 ? (
      <div className="d-flex flex-wrap gap-1">
        {dates.map((date) => {
          const passed = date <= today;
          const pillClass = passed ? 'passed' : basePillClass;
          const dateFormat = dates.length > 1 ? 'DD MMM' : 'DD MMM YYYY';
          return (
            <span key={date} className={`recurring-date-pill ${pillClass}`}>
              <FontAwesomeIcon icon={faCalendarDays} className="me-1" />
              {labelFor(passed)} <strong>{moment(date).locale(locale).format(dateFormat)}</strong>
            </span>
          );
        })}
      </div>
    ) : (
      <span className="recurring-date-pill muted">
        <FontAwesomeIcon icon={faCalendarDays} className="me-1" />
        {t('recurring_noOccurrence')}
      </span>
    );
  };

  const labelCell = (rule) => (
    <div>
      <div className="fw-semibold">{rule.label}</div>
      {rule.note ? <small className="text-muted">{rule.note}</small> : null}
    </div>
  );

  const amountCell = (rule) => {
    const isTransfer = rule.type === 'transfer';
    const className = rule.type === 'income' ? 'text-success' : isTransfer ? 'text-primary' : 'text-danger';
    const prefix = rule.type === 'income' ? '+' : rule.type === 'expense' ? '-' : '';
    return <span className={`fw-bold ${className}`}>{prefix}{formatMoney(rule.amount, currency)}</span>;
  };

  const activeCell = (rule) => {
    const active = rule.active !== false;
    return (
      <span className="d-inline-flex align-items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <Input
          type="switch"
          checked={active}
          onChange={() => toggleActive(rule)}
          aria-label={t('recurring_active')}
        />
        <small className="text-muted">{active ? t('recurring_activeOn') : t('recurring_activeOff')}</small>
      </span>
    );
  };

  const actionCell = (rule) => {
    const generatingRule = String(applyingRuleId || '') === String(rule._id);
    const alreadyGenerated = rule._alreadyGenerated === true;
    return (
      <div className="d-inline-flex align-items-center gap-1">
        {alreadyGenerated ? (
          <ConfirmActionDropdown
            onConfirm={(useToday) => handleApplyRule(rule, true, useToday)}
            icon={faCirclePlay}
            loading={generatingRule}
            title={t('recurring_ruleAlreadyGenerated')}
            buttonColor="outline-warning"
            confirmTitle={t('recurring_regenerateConfirmTitle')}
            confirmHelp={t('recurring_regenerateConfirmHelp')}
            confirmLabel={t('recurring_regenerateConfirmAction')}
            checkLabel={t('recurring_regenerateUseToday')}
          />
        ) : (
          <Button
            size="sm"
            color="outline-success"
            disabled={generatingRule}
            onClick={(e) => { e.stopPropagation(); handleApplyRule(rule); }}
            title={t('recurring_generateRule')}
            aria-label={t('recurring_generateRule')}
          >
            {generatingRule
              ? <Spinner size="sm" />
              : <FontAwesomeIcon icon={faCirclePlay} />}
          </Button>
        )}
        <Button
          size="sm"
          color="light"
          onClick={(e) => { e.stopPropagation(); openEdit(rule); }}
          title={t('edit')}
          aria-label={t('edit')}
        >
          <FontAwesomeIcon icon={faPenToSquare} />
        </Button>
        <ConfirmDeleteButton deleteFunction={deleteRecurringRequest} data={rule._id} />
      </div>
    );
  };

  const frequencyCell = (rule) => frequencyLabel(rule.frequency);

  const incomeExpenseColumns = [
    { label: t('label'), field: 'label', render: labelCell },
    { label: t('account'), field: 'accountId', render: (rule) => accountName(rule.accountId) },
    { label: t('category'), field: 'categoryId', render: (rule) => (rule.categoryId ? categoryName(rule.categoryId) : '—') },
    { label: t('recurring_frequency'), field: 'frequency', render: frequencyCell },
    { label: t('recurring_occurrenceCol'), field: 'occurrence', render: occurrenceCell },
    { label: t('amount'), field: 'amount', render: amountCell },
    { label: t('recurring_activeCol'), field: 'active', render: activeCell },
    { label: t('actions'), field: 'actions', render: actionCell },
  ];

  const transferColumns = [
    { label: t('label'), field: 'label', render: labelCell },
    {
      label: t('recurring_accountsCol'),
      field: 'accounts',
      render: (rule) => (
        <span className="fw-semibold">
          {accountName(rule.accountId)}
          {' → '}
          {accountName(rule.toAccountId)}
        </span>
      ),
    },
    { label: t('recurring_frequency'), field: 'frequency', render: frequencyCell },
    { label: t('recurring_occurrenceCol'), field: 'occurrence', render: occurrenceCell },
    { label: t('amount'), field: 'amount', render: amountCell },
    { label: t('recurring_activeCol'), field: 'active', render: activeCell },
    { label: t('actions'), field: 'actions', render: actionCell },
  ];

  const manualChargeStats = useMemo(() => {
    const byCharge = {};
    let expenseTotal = 0;
    let expenseCount = 0;
    let incomeTotal = 0;
    let incomeCount = 0;
    transactions.forEach((tx) => {
      if (!tx.manualChargeId) return;
      if (monthOf(tx.date, salaryDay) !== selectedMonth) return;
      const amount = Number(tx.amount) || 0;
      const key = String(tx.manualChargeId);
      if (!byCharge[key]) byCharge[key] = { count: 0, total: 0 };
      byCharge[key].count += 1;
      byCharge[key].total += amount;
      if (tx.type === 'income') {
        incomeTotal += amount;
        incomeCount += 1;
      } else if (tx.type === 'expense') {
        expenseTotal += amount;
        expenseCount += 1;
      }
    });
    return {
      byCharge, expenseTotal, expenseCount, incomeTotal, incomeCount,
    };
  }, [transactions, selectedMonth, salaryDay]);

  const manualChargeColumns = [
    {
      label: t('label'),
      field: 'label',
      render: (charge) => (
        <div>
          <div className="fw-semibold">{charge.label}</div>
          {charge.note ? <small className="text-muted">{charge.note}</small> : null}
        </div>
      ),
    },
    {
      label: t('type'),
      field: 'type',
      render: (charge) => (
        charge.type === 'income'
          ? <span className="badge bg-success">{t('txType_income')}</span>
          : <span className="badge bg-danger">{t('txType_expense')}</span>
      ),
    },
    {
      label: t('account'),
      field: 'accountId',
      render: (charge) => accountName(charge.accountId),
    },
    {
      label: t('category'),
      field: 'categoryId',
      render: (charge) => (charge.categoryId ? categoryName(charge.categoryId) : '—'),
    },
    {
      label: t('amount'),
      field: 'amount',
      render: (charge) => {
        const isIncome = charge.type === 'income';
        return (
          <span className={`fw-bold ${isIncome ? 'text-success' : 'text-danger'}`}>
            {isIncome ? '+' : '-'}{formatMoney(charge.amount, currency)}
          </span>
        );
      },
    },
    {
      label: t('manualCharges_monthCol'),
      field: 'month',
      render: (charge) => {
        const stat = manualChargeStats.byCharge[String(charge._id)];
        if (!stat) return <span className="text-muted">—</span>;
        return (
          <span className="badge bg-warning">
            x{stat.count} · {formatMoney(stat.total, currency)}
          </span>
        );
      },
    },
    {
      label: t('actions'),
      field: 'actions',
      render: (charge) => {
        const generating = String(generatingId || '') === String(charge._id);
        return (
          <div className="d-inline-flex align-items-center gap-1">
            <Button
              size="sm"
              color="outline-warning"
              disabled={generating}
              onClick={(e) => { e.stopPropagation(); handleGenerateManualCharge(charge); }}
              title={t('manualCharges_generate')}
              aria-label={t('manualCharges_generate')}
            >
              {generating ? <Spinner size="sm" /> : <FontAwesomeIcon icon={faCirclePlay} />}
            </Button>
            <Button
              size="sm"
              color="light"
              onClick={(e) => { e.stopPropagation(); openEditManualCharge(charge); }}
              title={t('edit')}
              aria-label={t('edit')}
            >
              <FontAwesomeIcon icon={faPenToSquare} />
            </Button>
            <ConfirmDeleteButton
              deleteFunction={deleteManualChargeRequest}
              data={charge._id}
              afterDelete={() => toast.success(t('manualCharges_deleted'))}
            />
          </div>
        );
      },
    },
  ];

  const emptyFor = (typeKey) => (
    accountFilter === 'all' ? t(typeKey) : t('recurring_none_filtered')
  );

  return (
    <Container fluid className="dashboard-page has-fab px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-3">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-1">{t('recurring_title')}</h1>
                <p className="text-muted mb-0">{t('recurring_subtitle')}</p>
              </div>
              <div className="d-flex flex-wrap gap-2 align-items-center">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <Button color="light" size="sm" onClick={() => { monthTouchedRef.current = true; setSelectedMonth(prevMonth(selectedMonth, 1)); }} aria-label={t('previousMonth')}>
                    <FontAwesomeIcon icon={faChevronLeft} />
                  </Button>
                  <MonthPicker value={selectedMonth} onChange={(month) => { monthTouchedRef.current = true; setSelectedMonth(month); }} />
                  <Button color="light" size="sm" onClick={() => { monthTouchedRef.current = true; setSelectedMonth(prevMonth(selectedMonth, -1)); }} aria-label={t('nextMonth')}>
                    <FontAwesomeIcon icon={faChevronRight} />
                  </Button>
                  <ResetFiltersButton
                    onClick={() => {
                      monthTouchedRef.current = false;
                      setSelectedMonth(currentBudgetMonth);
                      setAccountFilter('all');
                    }}
                  />
                  <span className="small text-muted">
                    {t('period')} : {budgetPeriodLabel(selectedMonth, salaryDay, i18n.language)}
                  </span>
                </div>
                <div className="d-flex align-items-center gap-2 recurring-account-filter">
                  <FontAwesomeIcon icon={faFilter} className="text-muted" />
                  <select
                    className="form-select"
                    style={{ minWidth: 170 }}
                    value={accountFilter}
                    onChange={(e) => setAccountFilter(e.target.value)}
                    aria-label={t('recurring_filterAccount')}
                    title={t('recurring_filterAccount')}
                  >
                    <option value="all">{t('recurring_allAccounts')}</option>
                    {accountsByType.map((group) => (
                      <optgroup key={group.value} label={t(group.labelKey)}>
                        {group.accounts.map((account) => (
                          <option key={account._id} value={account._id}>{account.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div className="header-actions d-none d-md-flex flex-wrap gap-2">
                  <Button color="secondary" outline onClick={() => openNew('transfer')}>
                    <FontAwesomeIcon icon={faArrowRightArrowLeft} className="me-2" />
                    {t('recurring_new_transfer')}
                  </Button>
                  <Button color="success" outline onClick={() => openNew('income')}>
                    <FontAwesomeIcon icon={faPlus} className="me-2" />
                    {t('recurring_new_income')}
                  </Button>
                  <Button color="primary" className="btn-custom" onClick={() => openNew('expense')}>
                    <FontAwesomeIcon icon={faPlus} className="me-2" />
                    {t('recurring_new_expense')}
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
        <Col lg={3} md={4} xs={12}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('recurring_fixedIncome')}</div>
                <div className="h5 fw-bold mb-0 text-success">{formatMoney(fixed.income, currency)}</div>
              </div>
              <FontAwesomeIcon icon={faArrowTrendUp} size="2x" className="text-success opacity-75" />
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={4} xs={12}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('recurring_fixedExpenses')}</div>
                <div className="h5 fw-bold mb-0 text-danger">{formatMoney(fixed.expenses, currency)}</div>
              </div>
              <FontAwesomeIcon icon={faArrowTrendDown} size="2x" className="text-danger opacity-75" />
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={4} xs={12}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('recurring_net')}</div>
                <div className={`h5 fw-bold mb-0 ${fixed.net >= 0 ? 'text-success' : 'text-danger'}`}>
                  {formatMoney(fixed.net, currency)}
                </div>
              </div>
              <FontAwesomeIcon icon={faScaleBalanced} size="2x" className="text-primary opacity-75" />
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={12} xs={12}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex flex-column justify-content-center h-100">
              <div className="small text-muted mb-2 text-capitalize">
                {monthLabel(selectedMonth, i18n.language)}
              </div>
              <div className="d-flex align-items-center gap-2">
                <Button
                  color="primary"
                  className="flex-grow-1"
                  onClick={handleApply}
                  disabled={applying || recurring.length === 0}
                >
                  <FontAwesomeIcon icon={faCirclePlay} className="me-2" />
                  {applying ? t('loading') : t('recurring_applyButton')}
                </Button>
                <span className="recurring-info-wrapper">
                  <button
                    type="button"
                    className="recurring-info-btn"
                    aria-label={t('recurring_applyInfoLabel')}
                    aria-describedby="recurring-apply-info"
                  >
                    <FontAwesomeIcon icon={faCircleInfo} />
                  </button>
                  <span id="recurring-apply-info" role="tooltip" className="recurring-info-tooltip">
                    {t('recurring_applyInfo')}
                  </span>
                </span>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xs={12}>
          <Card className="recurring-table-card border-0 shadow-sm">
            <CardBody className="p-0">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2">
                <div>
                  <h5 className="fw-bold mb-1 text-success">
                    <FontAwesomeIcon icon={faArrowTrendUp} className="me-2" />
                    {t('recurring_incomeTitle')}
                  </h5>
                  <small className="text-muted">{t('recurring_ruleCount', { count: incomeRules.length })}</small>
                </div>
                <Button size="sm" color="success" outline onClick={() => openNew('income')}>
                  <FontAwesomeIcon icon={faPlus} className="me-1" /> {t('add')}
                </Button>
              </div>
              <TableList
                data={incomeRules}
                columns={incomeExpenseColumns}
                onRowClick={openEdit}
                emptyText={emptyFor('recurring_none_income')}
              />
            </CardBody>
          </Card>
        </Col>

        <Col xs={12}>
          <Card className="recurring-table-card border-0 shadow-sm">
            <CardBody className="p-0">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2">
                <div>
                  <h5 className="fw-bold mb-1 text-danger">
                    <FontAwesomeIcon icon={faArrowTrendDown} className="me-2" />
                    {t('recurring_expenseTitle')}
                  </h5>
                  <small className="text-muted">{t('recurring_ruleCount', { count: expenseRules.length })}</small>
                </div>
                <Button size="sm" color="danger" outline onClick={() => openNew('expense')}>
                  <FontAwesomeIcon icon={faPlus} className="me-1" /> {t('add')}
                </Button>
              </div>
              <TableList
                data={expenseRules}
                columns={incomeExpenseColumns}
                onRowClick={openEdit}
                emptyText={emptyFor('recurring_none_expense')}
              />
            </CardBody>
          </Card>
        </Col>

        <Col xs={12}>
          <Card className="recurring-table-card border-0 shadow-sm">
            <CardBody className="p-0">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2">
                <div>
                  <h5 className="fw-bold mb-1 text-primary">
                    <FontAwesomeIcon icon={faArrowRightArrowLeft} className="me-2" />
                    {t('recurring_transferTitle')}
                  </h5>
                  <small className="text-muted">{t('recurring_ruleCount', { count: transferRules.length })}</small>
                </div>
                <Button size="sm" color="primary" outline onClick={() => openNew('transfer')}>
                  <FontAwesomeIcon icon={faPlus} className="me-1" /> {t('add')}
                </Button>
              </div>
              <TableList
                data={transferRules}
                columns={transferColumns}
                onRowClick={openEdit}
                emptyText={emptyFor('recurring_none_transfer')}
              />
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mt-1">
        <Col xs={12}>
          <Card className="recurring-table-card border-0 shadow-sm">
            <CardBody className="p-0">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 px-3 py-3">
                <div>
                  <h5 className="fw-bold mb-1 text-warning">
                    {t('manualCharges_title')}
                  </h5>
                  <small className="text-muted">{t('manualCharges_subtitle')}</small>
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <div
                    className="manualChargesKpi d-flex align-items-center gap-2 px-2 py-2 rounded bg-light border"
                    title={t('manualCharges_kpiLabel')}
                  >
                    <FontAwesomeIcon icon={faReceipt} className="text-warning" />
                    <div>
                      <div className="fw-bold text-warning">
                        {formatMoney(manualChargeStats.expenseTotal, currency)}
                      </div>
                    </div>
                  </div>
                  <div
                    className="manualChargesKpi d-flex align-items-center gap-2 px-2 py-2 rounded bg-light border"
                    title={t('manualCharges_kpiIncomeLabel')}
                  >
                    <FontAwesomeIcon icon={faArrowTrendUp} className="text-success" />
                    <div>
                      <div className="fw-bold text-success">
                        {formatMoney(manualChargeStats.incomeTotal, currency)}
                      </div>
                    </div>
                  </div>
                  <Button size="sm" color="warning" outline onClick={() => openNewManualCharge('expense')}>
                    <FontAwesomeIcon icon={faPlus} className="me-1" /> {t('manualCharges_add')}
                  </Button>
                  <Button size="sm" color="success" outline onClick={() => openNewManualCharge('income')}>
                    <FontAwesomeIcon icon={faPlus} className="me-1" /> {t('manualCharges_addIncome')}
                  </Button>
                </div>
              </div>
              <TableList
                data={manualCharges}
                columns={manualChargeColumns}
                onRowClick={openEditManualCharge}
                emptyText={t('manualCharges_empty')}
              />
            </CardBody>
          </Card>
        </Col>
      </Row>
        </>
      )}

      <FloatingActionMenu
        items={[
          { key: 'transfer', label: t('recurring_new_transfer'), icon: faArrowRightArrowLeft, onClick: () => openNew('transfer') },
          { key: 'income', label: t('recurring_new_income'), icon: faArrowTrendUp, onClick: () => openNew('income') },
          { key: 'expense', label: t('recurring_new_expense'), icon: faArrowTrendDown, onClick: () => openNew('expense') },
          { key: 'manual-charge', label: t('manualCharges_add'), icon: faReceipt, onClick: () => openNewManualCharge('expense') },
        ]}
      />
      <RecurringModal
        isOpen={modalOpen}
        toggle={() => setModalOpen(false)}
        data={editingRule}
        defaultType={defaultType}
      />
      <ManualChargeModal
        isOpen={manualModalOpen}
        toggle={closeManualChargeModal}
        data={editingManualCharge}
        defaultType={manualDefaultType}
      />
    </Container>
  );
}
