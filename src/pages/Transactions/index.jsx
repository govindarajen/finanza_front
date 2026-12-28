import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import { toast } from 'react-toastify';
import {
  Container, Row, Col, Card, CardBody, Button, Input,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faRepeat, faArrowTrendUp, faArrowTrendDown, faScaleBalanced,
  faPenToSquare, faChevronLeft, faChevronRight,
} from '@fortawesome/free-solid-svg-icons';

import TableList from '../../components/ui/tables/TableList';
import TransactionModal from '../../components/Modals/TransactionModal';
import FloatingActionMenu from '../../components/ui/FloatingActionMenu';
import MonthPicker from '../../components/ui/MonthPicker';
import ConfirmDeleteButton from '../../components/ui/ConfirmDeleteButton';
import ResetFiltersButton from '../../components/ui/ResetFiltersButton';
import DeleteDropDown from '../../components/ui/deleteDropDown';
import LoadingBlock from '../../components/ui/LoadingBlock';
import { getAllAccountsRequest } from '../../redux/accounts/accountsReducer';
import { getAllCategoriesRequest } from '../../redux/categories/categoriesReducer';
import {
  getAllTransactionsRequest, deleteTransactionRequest, bulkDeleteTransactionsRequest,
} from '../../redux/transactions/transactionsReducer';
import {
  getAllRecurringRequest, applyRecurringRequest, clearRecurringApplied,
} from '../../redux/recurring/recurringReducer';
import { getProfileRequest } from '../../redux/profile/profileReducer';
import { dictionary } from '../../helpers/dictionary';
import {
  formatMoney, monthOf, monthLabel, todayStr, budgetPeriodLabel, prevMonth,
  computeAccountUnspent, filterTransactionsForStats, isAccountIncludedInStats,
} from '../../helpers/finance';

export default function TransactionsPage() {
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();

  const { accounts } = useSelector((state) => state.accounts.value);
  const accountsLoading = useSelector((state) => state.accounts.loading);
  const { categories } = useSelector((state) => state.categories.value);
  const categoriesLoading = useSelector((state) => state.categories.loading);
  const { transactions } = useSelector((state) => state.transactions.value);
  const transactionsLoading = useSelector((state) => state.transactions.loading);
  const loading = transactionsLoading || accountsLoading || categoriesLoading;
  const { applying, lastApplied } = useSelector((state) => state.recurring);
  const { profile } = useSelector((state) => state.profile.value);
  const currency = profile?.currency || 'EUR';
  const salaryDay = Number(profile?.salaryDay) || 1;
  const currentBudgetMonth = monthOf(todayStr(), salaryDay);

  const [searchParams, setSearchParams] = useSearchParams();
  const searchParam = searchParams.get('search') || '';

  const [monthFilter, setMonthFilter] = useState(currentBudgetMonth);
  const monthTouchedRef = useRef(false);
  const [accountFilter, setAccountFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState(searchParam);

  useEffect(() => {
    setSearch(searchParam);
  }, [searchParam]);

  useEffect(() => {
    if (!monthTouchedRef.current) setMonthFilter(currentBudgetMonth);
  }, [currentBudgetMonth]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [defaultType, setDefaultType] = useState('expense');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  useEffect(() => {
    setSelectedIds([]);
    setBulkDeleteOpen(false);
  }, [monthFilter, accountFilter, typeFilter, categoryFilter, search]);

  useEffect(() => {
    // Drop deleted transactions from the current selection.
    setSelectedIds((prev) => {
      if (prev.length === 0) return prev;
      const existing = new Set(transactions.map((tx) => String(tx._id)));
      const next = prev.filter((id) => existing.has(String(id)));
      return next.length === prev.length ? prev : next;
    });
  }, [transactions]);

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllAccountsRequest());
    dispatch(getAllCategoriesRequest());
    dispatch(getAllTransactionsRequest());
    dispatch(getAllRecurringRequest());
  }, [dispatch]);

  useEffect(() => {
    if (!lastApplied) return;
    toast.success(t('recurring_appliedCount', { count: lastApplied.created }));
    dispatch(clearRecurringApplied());
  }, [lastApplied, dispatch, t]);

  const accountName = (id) => accounts.find((account) => account._id === id)?.name || t('noneAccount');
  const categoryName = (id) => categories.find((category) => category._id === id)?.name || t('noneCategory');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (monthFilter && monthOf(tx.date, salaryDay) !== monthFilter) return false;
        if (accountFilter !== 'all' && tx.accountId !== accountFilter && tx.toAccountId !== accountFilter) return false;
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
        if (query) {
          const haystack = `${tx.label || ''} ${tx.note || ''}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const byDate = String(b.date || '').localeCompare(String(a.date || ''));
        if (byDate !== 0) return byDate;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [transactions, monthFilter, accountFilter, typeFilter, categoryFilter, search, salaryDay]);

  const summary = useMemo(() => {
    let income = 0;
    let expenses = 0;
    let transfers = 0;
    filtered.forEach((tx) => {
      const amount = Number(tx.amount) || 0;
      if (tx.type === 'income') income += amount;
      else if (tx.type === 'expense') expenses += amount;
      else if (tx.type === 'transfer') transfers += amount;
    });
    return { income, expenses, transfers, net: income - expenses };
  }, [filtered]);

  const statsAccounts = useMemo(
    () => accounts.filter((account) => !account.isArchived && isAccountIncludedInStats(account)),
    [accounts]
  );
  const statsTransactions = useMemo(
    () => filterTransactionsForStats(transactions, accounts),
    [transactions, accounts]
  );
  const accountUnspent = useMemo(
    () => computeAccountUnspent(
      statsAccounts,
      statsTransactions,
      monthFilter ? { month: monthFilter, startDay: salaryDay } : { startDay: salaryDay }
    ),
    [statsAccounts, statsTransactions, monthFilter, salaryDay]
  );
  const accountUnspentRows = useMemo(
    () => (accountFilter === 'all'
      ? accountUnspent.rows
      : accountUnspent.rows.filter((row) => String(row.account._id) === String(accountFilter))),
    [accountUnspent, accountFilter]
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

  const columns = [
    {
      label: t('date'),
      field: 'dateLabel',
      render: (row) => (
        <div className="d-flex flex-wrap align-items-center gap-1">
          <span>{row.dateLabel}</span>
          {salaryDay > 1 && row.budgetMonthLabel && (
            <span
              className="badge bg-light text-muted"
              title={t('transactions_budgetMonth')}
            >
              {monthLabel(row.budgetMonthLabel, i18n.language)}
            </span>
          )}
        </div>
      ),
    },
    {
      label: t('label'),
      field: 'label',
      render: (row) => (
        <span className="fw-semibold">
          {row.label}
          {row.recurringId && (
            <span className="badge bg-light text-muted ms-2" title={t('transaction_recurringBadge')}>
              <FontAwesomeIcon icon={faRepeat} />
            </span>
          )}
        </span>
      ),
    },
    {
      label: t('type'),
      field: 'typeLabel',
      render: (row) => (
        <span className={`badge ${row.type === 'income' ? 'bg-success' : row.type === 'expense' ? 'bg-danger' : 'bg-primary'}`}>
          {row.typeLabel}
        </span>
      ),
    },
    { label: t('category'), field: 'categoryName' },
    { label: t('account'), field: 'accountLabel' },
    {
      label: t('amount'),
      field: 'amountLabel',
      render: (row) => (
        <span className={`fw-bold ${row.type === 'income' ? 'text-success' : row.type === 'expense' ? 'text-danger' : 'text-primary'}`}>
          {row.type === 'income' ? '+' : row.type === 'expense' ? '-' : ''}{row.amountLabel}
        </span>
      ),
    },
    {
      label: t('actions'),
      field: 'actions',
      render: (row) => (
        <div className="d-inline-flex align-items-center gap-1">
          <Button
            size="sm"
            color="light"
            onClick={(e) => { e.stopPropagation(); openEdit(row); }}
            title={t('edit')}
            aria-label={t('edit')}
          >
            <FontAwesomeIcon icon={faPenToSquare} />
          </Button>
          <ConfirmDeleteButton deleteFunction={deleteTransactionRequest} data={row._id} />
        </div>
      ),
    },
  ];

  const tableData = useMemo(() => filtered.map((tx) => ({
    ...tx,
    dateLabel: moment(tx.date).format('DD/MM/YYYY'),
    budgetMonthLabel: monthOf(tx.date, salaryDay),
    typeLabel: t(`txType_${tx.type}`),
    categoryName: tx.type === 'transfer' ? t('txType_transfer') : categoryName(tx.categoryId),
    accountLabel: tx.type === 'transfer'
      ? `${accountName(tx.accountId)} → ${accountName(tx.toAccountId)}`
      : accountName(tx.accountId),
    amountLabel: formatMoney(tx.amount, currency),
  })), [filtered, accounts, categories, currency, t, salaryDay]);

  const openNew = (type) => {
    setEditingTransaction(null);
    setDefaultType(type);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingTransaction(row);
    setDefaultType(row.type);
    setModalOpen(true);
  };

  const resetFilters = () => {
    monthTouchedRef.current = false;
    setMonthFilter(currentBudgetMonth);
    setAccountFilter('all');
    setTypeFilter('all');
    setCategoryFilter('all');
    setSearch('');
    if (searchParams.get('search')) setSearchParams({}, { replace: true });
  };

  const handleApplyRecurring = () => {
    if (!monthFilter) {
      toast.warning(t('recurring_applyNoMonth'));
      return;
    }
    dispatch(applyRecurringRequest({ month: monthFilter, startDay: salaryDay }));
  };

  return (
    <Container fluid className="dashboard-page has-fab px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-3">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-1">{t('transactions_title')}</h1>
                <p className="text-muted mb-0">{t('transactions_subtitle')}</p>
              </div>
              <div className="header-actions d-none d-md-flex flex-wrap gap-2">
                <Button color="secondary" outline onClick={handleApplyRecurring} disabled={applying}>
                  <FontAwesomeIcon icon={faRepeat} className="me-2" />
                  {t('transactions_applyRecurring')}
                </Button>
                <Button color="success" outline onClick={() => openNew('income')}>
                  <FontAwesomeIcon icon={faPlus} className="me-2" />
                  {t('txType_income')}
                </Button>
                <Button color="primary" className="btn-custom" onClick={() => openNew('expense')}>
                  <FontAwesomeIcon icon={faPlus} className="me-2" />
                  {t('transaction_new')}
                </Button>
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
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('dashboard_monthIncome')}</div>
                <div className="h5 fw-bold mb-0 text-success">{formatMoney(summary.income, currency)}</div>
              </div>
              <FontAwesomeIcon icon={faArrowTrendUp} size="2x" className="text-success opacity-75" />
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('dashboard_monthExpenses')}</div>
                <div className="h5 fw-bold mb-0 text-danger">{formatMoney(summary.expenses, currency)}</div>
              </div>
              <FontAwesomeIcon icon={faArrowTrendDown} size="2x" className="text-danger opacity-75" />
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('transactions_netShort')}</div>
                <div className={`h5 fw-bold mb-0 ${summary.net >= 0 ? 'text-success' : 'text-danger'}`}>
                  {formatMoney(summary.net, currency)}
                </div>
              </div>
              <FontAwesomeIcon icon={faScaleBalanced} size="2x" className="text-primary opacity-75" />
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('transactions_count')}</div>
                <div className="h5 fw-bold mb-0">{filtered.length}</div>
              </div>
              <FontAwesomeIcon icon={faRepeat} size="2x" className="text-info opacity-75" />
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="mb-3">
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-3">
              <Row className="g-2 align-items-start">
                <Col lg={3} md={6} xs={12}>
                  <label className="form-label small text-muted mb-1">
                    {t('period')}
                    {monthFilter && (
                      <span className="fw-normal text-lowercase">
                        {' : '}{budgetPeriodLabel(monthFilter, salaryDay, i18n.language)}
                      </span>
                    )}
                  </label>
                  <div className="d-flex gap-1 align-items-center">
                    <Button
                      color="light"
                      size="sm"
                      onClick={() => {
                        monthTouchedRef.current = true;
                        setMonthFilter(prevMonth(monthFilter || currentBudgetMonth, 1));
                      }}
                      aria-label={t('previousMonth')}
                    >
                      <FontAwesomeIcon icon={faChevronLeft} />
                    </Button>
                    <MonthPicker
                      value={monthFilter}
                      onChange={(month) => { monthTouchedRef.current = true; setMonthFilter(month); }}
                      allowEmpty
                      className="flex-grow-1"
                    />
                    <Button
                      color="light"
                      size="sm"
                      onClick={() => {
                        monthTouchedRef.current = true;
                        setMonthFilter(prevMonth(monthFilter || currentBudgetMonth, -1));
                      }}
                      aria-label={t('nextMonth')}
                    >
                      <FontAwesomeIcon icon={faChevronRight} />
                    </Button>
                    <Button size="sm" color="light" onClick={() => { monthTouchedRef.current = true; setMonthFilter(''); }} title={t('transactions_filterAllMonths')}>
                      {t('all')}
                    </Button>
                  </div>
                </Col>
                <Col lg={2} md={6} xs={6}>
                  <label className="form-label small text-muted mb-1">{t('account')}</label>
                  <Input type="select" value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)}>
                    <option value="all">{t('all')}</option>
                    {accounts.map((account) => (
                      <option key={account._id} value={account._id}>{account.name}</option>
                    ))}
                  </Input>
                </Col>
                <Col lg={2} md={6} xs={6}>
                  <label className="form-label small text-muted mb-1">{t('type')}</label>
                  <Input type="select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                    <option value="all">{t('all')}</option>
                    {dictionary.transactionTypes.map((item) => (
                      <option key={item.value} value={item.value}>{t(item.labelKey)}</option>
                    ))}
                  </Input>
                </Col>
                <Col lg={2} md={6} xs={6}>
                  <label className="form-label small text-muted mb-1">{t('category')}</label>
                  <Input type="select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                    <option value="all">{t('all')}</option>
                    {categories.map((category) => (
                      <option key={category._id} value={category._id}>{category.name}</option>
                    ))}
                  </Input>
                </Col>
                <Col lg={3} md={6} xs={12}>
                  <label className="form-label small text-muted mb-1">{t('search')}</label>
                  <div className="d-flex gap-2 align-items-center">
                    <Input
                      type="search"
                      className="flex-grow-1"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t('transactions_searchPlaceholder')}
                    />
                    <ResetFiltersButton onClick={resetFilters} showLabel />
                  </div>
                </Col>
              </Row>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-0">
              {selectedIds.length > 0 && (
                <div className="bulkBar d-flex flex-wrap justify-content-between align-items-center gap-2 p-3">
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
                      deleteFunction={bulkDeleteTransactionsRequest}
                      data={selectedIds}
                      isOpen={bulkDeleteOpen}
                      toggle={() => setBulkDeleteOpen((prev) => !prev)}
                      afterDelete={() => { setSelectedIds([]); setBulkDeleteOpen(false); }}
                    />
                  </div>
                </div>
              )}
              <TableList
                data={tableData}
                columns={columns}
                onRowClick={openEdit}
                emptyText={loading ? t('loading') : t('transactions_empty')}
                selectable
                selectedRowIds={selectedIds}
                onSelectionChange={setSelectedIds}
              />
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mt-1">
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <div className="d-flex align-items-center gap-2">
                  <FontAwesomeIcon icon={faScaleBalanced} className="text-primary" />
                  <h5 className="fw-bold mb-0">{t('stats_byAccountTitle')}</h5>
                </div>
                <small className="text-muted text-capitalize">
                  {monthFilter ? monthLabel(monthFilter, i18n.language) : t('transactions_filterAllMonths')}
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
                        const isSelected = accountFilter === String(row.account._id);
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
                      {accountFilter === 'all' && (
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

      <FloatingActionMenu
        items={[
          { key: 'expense', label: t('transaction_new'), icon: faPlus, onClick: () => openNew('expense') },
          { key: 'income', label: t('transaction_new_income'), icon: faArrowTrendUp, onClick: () => openNew('income') },
          { key: 'recurring', label: t('transactions_applyRecurring'), icon: faRepeat, onClick: handleApplyRecurring },
        ]}
      />
      <TransactionModal
        isOpen={modalOpen}
        toggle={() => setModalOpen(false)}
        data={editingTransaction}
        defaultType={defaultType}
      />
    </Container>
  );
}
