import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import { toast } from 'react-toastify';
import {
  Container, Row, Col, Card, CardBody, Button, Input,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faArrowTrendUp, faArrowTrendDown, faScaleBalanced,
  faPenToSquare, faChevronLeft, faChevronRight, faCirclePlay, faCalendarDays,
  faFilter, faArrowRightArrowLeft, faCircleInfo,
} from '@fortawesome/free-solid-svg-icons';

import RecurringModal from '../../components/Modals/RecurringModal';
import FloatingActionMenu from '../../components/ui/FloatingActionMenu';
import TableList from '../../components/ui/tables/TableList';
import MonthPicker from '../../components/ui/MonthPicker';
import ConfirmDeleteButton from '../../components/ui/ConfirmDeleteButton';
import ResetFiltersButton from '../../components/ui/ResetFiltersButton';
import LoadingBlock from '../../components/ui/LoadingBlock';
import { getAllAccountsRequest } from '../../redux/accounts/accountsReducer';
import { getAllCategoriesRequest } from '../../redux/categories/categoriesReducer';
import {
  getAllRecurringRequest, updateRecurringRequest, deleteRecurringRequest,
  applyRecurringRequest, clearRecurringApplied,
} from '../../redux/recurring/recurringReducer';
import { getProfileRequest } from '../../redux/profile/profileReducer';
import { dictionary } from '../../helpers/dictionary';
import {
  formatMoney, getMonthlyFixedTotals, occurrencesInMonth, monthLabel, prevMonth, todayMonth,
} from '../../helpers/finance';

export default function RecurringPage() {
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();

  const { accounts } = useSelector((state) => state.accounts.value);
  const accountsLoading = useSelector((state) => state.accounts.loading);
  const { categories } = useSelector((state) => state.categories.value);
  const categoriesLoading = useSelector((state) => state.categories.loading);
  const { recurring } = useSelector((state) => state.recurring.value);
  const { loading: recurringLoading, applying, lastApplied } = useSelector((state) => state.recurring);
  const { profile } = useSelector((state) => state.profile.value);
  const currency = profile?.currency || 'EUR';
  const loading = accountsLoading || categoriesLoading || recurringLoading;

  const [selectedMonth, setSelectedMonth] = useState(todayMonth());
  const [accountFilter, setAccountFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [defaultType, setDefaultType] = useState('expense');

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllAccountsRequest());
    dispatch(getAllCategoriesRequest());
    dispatch(getAllRecurringRequest());
  }, [dispatch]);

  useEffect(() => {
    if (!lastApplied) return;
    toast.success(t('recurring_appliedCount', { count: lastApplied.created }));
    dispatch(clearRecurringApplied());
  }, [lastApplied, dispatch, t]);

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

  const fixed = useMemo(
    () => getMonthlyFixedTotals(filteredRecurring, selectedMonth),
    [filteredRecurring, selectedMonth]
  );
  const { incomeRules, expenseRules, transferRules } = useMemo(() => {
    const income = [];
    const expense = [];
    const transfer = [];
    filteredRecurring.forEach((rule) => {
      if (rule.type === 'income') income.push(rule);
      else if (rule.type === 'expense') expense.push(rule);
      else if (rule.type === 'transfer') transfer.push(rule);
    });
    return { incomeRules: income, expenseRules: expense, transferRules: transfer };
  }, [filteredRecurring]);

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

  const formatDates = (dates) => {
    const locale = (i18n.language || 'fr').startsWith('en') ? 'en' : 'fr';
    if (dates.length === 1) {
      return moment(dates[0]).locale(locale).format('DD MMM YYYY');
    }
    return dates.map((date) => moment(date).locale(locale).format('DD MMM')).join(', ');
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

  const toggleActive = (rule) => {
    dispatch(updateRecurringRequest({
      recurringId: rule._id,
      recurringData: { active: !(rule.active !== false) },
    }));
  };

  const handleApply = () => {
    dispatch(applyRecurringRequest({ month: selectedMonth }));
  };

  const occurrenceCell = (rule) => {
    const dates = occurrencesInMonth(rule, selectedMonth);
    const isTransfer = rule.type === 'transfer';
    const pillClass = rule.type === 'income' ? 'income' : isTransfer ? 'transfer' : 'expense';
    const dateLabel = rule.type === 'income'
      ? t('recurring_receivedOn')
      : isTransfer
        ? t('recurring_transferOn')
        : t('recurring_debitOn');
    return dates.length > 0 ? (
      <span className={`recurring-date-pill ${pillClass}`}>
        <FontAwesomeIcon icon={faCalendarDays} className="me-1" />
        {dateLabel} <strong>{formatDates(dates)}</strong>
      </span>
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

  const actionCell = (rule) => (
    <div className="d-inline-flex align-items-center gap-1">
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
                <div className="d-flex align-items-center gap-2">
                  <Button color="light" size="sm" onClick={() => setSelectedMonth(prevMonth(selectedMonth, 1))} aria-label={t('previousMonth')}>
                    <FontAwesomeIcon icon={faChevronLeft} />
                  </Button>
                  <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
                  <Button color="light" size="sm" onClick={() => setSelectedMonth(prevMonth(selectedMonth, -1))} aria-label={t('nextMonth')}>
                    <FontAwesomeIcon icon={faChevronRight} />
                  </Button>
                  <ResetFiltersButton
                    onClick={() => {
                      setSelectedMonth(todayMonth());
                      setAccountFilter('all');
                    }}
                  />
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
              <div className="small text-muted mb-2 text-capitalize">{monthLabel(selectedMonth, i18n.language)}</div>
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
        </>
      )}

      <FloatingActionMenu
        items={[
          { key: 'transfer', label: t('recurring_new_transfer'), icon: faArrowRightArrowLeft, onClick: () => openNew('transfer') },
          { key: 'income', label: t('recurring_new_income'), icon: faArrowTrendUp, onClick: () => openNew('income') },
          { key: 'expense', label: t('recurring_new_expense'), icon: faArrowTrendDown, onClick: () => openNew('expense') },
        ]}
      />
      <RecurringModal
        isOpen={modalOpen}
        toggle={() => setModalOpen(false)}
        data={editingRule}
        defaultType={defaultType}
      />
    </Container>
  );
}
