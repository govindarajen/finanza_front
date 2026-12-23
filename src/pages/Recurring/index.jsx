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
  faPlus, faRepeat, faArrowTrendUp, faArrowTrendDown, faScaleBalanced,
  faPenToSquare, faChevronLeft, faChevronRight, faCirclePlay, faCalendarDays,
  faFilter,
} from '@fortawesome/free-solid-svg-icons';

import RecurringModal from '../../components/Modals/RecurringModal';
import FloatingActionMenu from '../../components/ui/FloatingActionMenu';
import { getAllAccountsRequest } from '../../redux/accounts/accountsReducer';
import { getAllCategoriesRequest } from '../../redux/categories/categoriesReducer';
import {
  getAllRecurringRequest, updateRecurringRequest, applyRecurringRequest, clearRecurringApplied,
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
  const { categories } = useSelector((state) => state.categories.value);
  const { recurring } = useSelector((state) => state.recurring.value);
  const { applying, lastApplied } = useSelector((state) => state.recurring);
  const { profile } = useSelector((state) => state.profile.value);
  const currency = profile?.currency || 'EUR';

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
      : recurring.filter((rule) => rule.accountId === accountFilter)
  ), [recurring, accountFilter]);

  const fixed = useMemo(
    () => getMonthlyFixedTotals(filteredRecurring, selectedMonth),
    [filteredRecurring, selectedMonth]
  );
  const incomeRules = filteredRecurring.filter((rule) => rule.type === 'income');
  const expenseRules = filteredRecurring.filter((rule) => rule.type === 'expense');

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

  const renderRule = (rule) => {
    const dates = occurrencesInMonth(rule, selectedMonth);
    const active = rule.active !== false;
    return (
      <div key={rule._id} className={`p-3 rounded border mb-2 recurring-rule-card ${active ? '' : 'opacity-50 bg-light'}`}>
        <div className="d-flex justify-content-between align-items-start gap-2 recurring-rule-top">
          <div className="d-flex align-items-center gap-2 recurring-rule-main">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-circle recurring-rule-icon"
              style={{ width: 36, height: 36, backgroundColor: rule.type === 'income' ? '#84CC16' : '#FB7185', color: '#0B0F19' }}
            >
              <FontAwesomeIcon icon={faRepeat} />
            </span>
            <div className="min-w-0">
              <div className="fw-bold">{rule.label}</div>
              <small className="text-muted">
                {frequencyLabel(rule.frequency)} · {accountName(rule.accountId)}
                {rule.categoryId ? ` · ${categoryName(rule.categoryId)}` : ''}
              </small>
            </div>
          </div>
          <div className="text-end recurring-rule-side">
            <div className={`fw-bold ${rule.type === 'income' ? 'text-success' : 'text-danger'}`}>
              {rule.type === 'income' ? '+' : '-'}{formatMoney(rule.amount, currency)}
            </div>
            {dates.length > 0 ? (
              <span className={`recurring-date-pill ${rule.type === 'income' ? 'income' : 'expense'}`}>
                <FontAwesomeIcon icon={faCalendarDays} className="me-1" />
                {rule.type === 'income' ? t('recurring_receivedOn') : t('recurring_debitOn')}
                {' '}
                <strong>{formatDates(dates)}</strong>
              </span>
            ) : (
              <span className="recurring-date-pill muted">
                <FontAwesomeIcon icon={faCalendarDays} className="me-1" />
                {t('recurring_noOccurrence')}
              </span>
            )}
          </div>
        </div>
        <div className="d-flex justify-content-between align-items-center mt-2 recurring-rule-actions">
          <div className="d-flex align-items-center gap-2">
            <Input
              type="switch"
              checked={active}
              onChange={() => toggleActive(rule)}
              aria-label={t('recurring_active')}
            />
            <small className="text-muted">{active ? t('recurring_activeOn') : t('recurring_activeOff')}</small>
          </div>
          <Button size="sm" color="light" onClick={() => openEdit(rule)} title={t('edit')}>
            <FontAwesomeIcon icon={faPenToSquare} />
          </Button>
        </div>
      </div>
    );
  };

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
                  <input
                    type="month"
                    className="form-control"
                    style={{ maxWidth: 160 }}
                    value={selectedMonth}
                    onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                  />
                  <Button color="light" size="sm" onClick={() => setSelectedMonth(prevMonth(selectedMonth, -1))} aria-label={t('nextMonth')}>
                    <FontAwesomeIcon icon={faChevronRight} />
                  </Button>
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
              <Button color="primary" onClick={handleApply} disabled={applying || recurring.length === 0}>
                <FontAwesomeIcon icon={faCirclePlay} className="me-2" />
                {applying ? t('loading') : t('recurring_applyButton')}
              </Button>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3">
        <Col lg={6} xs={12}>
          <Card className="border-0 shadow-sm h-100">
            <CardBody className="p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0 text-success">
                  <FontAwesomeIcon icon={faArrowTrendUp} className="me-2" />
                  {t('recurring_incomeTitle')}
                </h5>
                <Button size="sm" color="success" outline className="d-none d-md-inline-flex" onClick={() => openNew('income')}>
                  <FontAwesomeIcon icon={faPlus} className="me-1" /> {t('add')}
                </Button>
              </div>
              {incomeRules.length === 0 ? (
                <p className="text-muted mb-0">
                  {accountFilter === 'all' ? t('recurring_none_income') : t('recurring_none_filtered')}
                </p>
              ) : incomeRules.map(renderRule)}
            </CardBody>
          </Card>
        </Col>
        <Col lg={6} xs={12}>
          <Card className="border-0 shadow-sm h-100">
            <CardBody className="p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0 text-danger">
                  <FontAwesomeIcon icon={faArrowTrendDown} className="me-2" />
                  {t('recurring_expenseTitle')}
                </h5>
                <Button size="sm" color="danger" outline className="d-none d-md-inline-flex" onClick={() => openNew('expense')}>
                  <FontAwesomeIcon icon={faPlus} className="me-1" /> {t('add')}
                </Button>
              </div>
              {expenseRules.length === 0 ? (
                <p className="text-muted mb-0">
                  {accountFilter === 'all' ? t('recurring_none_expense') : t('recurring_none_filtered')}
                </p>
              ) : expenseRules.map(renderRule)}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <FloatingActionMenu
        items={[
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
