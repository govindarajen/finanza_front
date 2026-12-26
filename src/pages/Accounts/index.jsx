import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  Container, Row, Col, Card, CardBody, Button,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faArrowRightArrowLeft, faWallet, faBuildingColumns,
  faPiggyBank, faMoneyBillWave, faPenToSquare,
} from '@fortawesome/free-solid-svg-icons';
import { getAllAccountsRequest, deleteAccountRequest } from '../../redux/accounts/accountsReducer';
import { getAllTransactionsRequest } from '../../redux/transactions/transactionsReducer';
import { getProfileRequest } from '../../redux/profile/profileReducer';
import { computeAccountBalances, formatMoney } from '../../helpers/finance';
import { dictionary } from '../../helpers/dictionary';
import AccountModal from '../../components/Modals/AccountModal';
import TransferModal from '../../components/Modals/TransferModal';
import FloatingActionMenu from '../../components/ui/FloatingActionMenu';
import ConfirmDeleteButton from '../../components/ui/ConfirmDeleteButton';
import LoadingBlock from '../../components/ui/LoadingBlock';

export default function AccountsPage() {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const { accounts } = useSelector((state) => state.accounts.value);
  const accountsLoading = useSelector((state) => state.accounts.loading);
  const { transactions } = useSelector((state) => state.transactions.value);
  const transactionsLoading = useSelector((state) => state.transactions.loading);
  const { profile } = useSelector((state) => state.profile.value);
  const currency = profile?.currency || 'EUR';
  const loading = accountsLoading || transactionsLoading;

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferFromId, setTransferFromId] = useState('');
  const [transferToId, setTransferToId] = useState('');

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllAccountsRequest());
    dispatch(getAllTransactionsRequest());
  }, [dispatch]);

  const balances = useMemo(
    () => computeAccountBalances(accounts, transactions),
    [accounts, transactions]
  );
  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const totalBalance = activeAccounts.reduce((sum, account) => sum + (balances[account._id] || 0), 0);

  const totalByType = (type) => activeAccounts
    .filter((account) => account.type === type)
    .reduce((sum, account) => sum + (balances[account._id] || 0), 0);

  const iconForType = (type) => {
    if (type === 'cash') return faMoneyBillWave;
    if (type === 'savings') return faPiggyBank;
    return faBuildingColumns;
  };

  const typeLabel = (type) => {
    const found = dictionary.accountTypes.find((item) => item.value === type);
    return found ? t(found.labelKey) : type;
  };

  const openNewAccount = () => {
    setEditingAccount(null);
    setAccountModalOpen(true);
  };

  const openEditAccount = (account) => {
    setEditingAccount(account);
    setAccountModalOpen(true);
  };

  const openTransfer = (fromId = '') => {
    setTransferFromId(fromId || '');
    setTransferToId('');
    setTransferOpen(true);
  };

  return (
    <Container fluid className="dashboard-page has-fab px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-3">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-1">{t('accounts_title')}</h1>
                <p className="text-muted mb-0">{t('accounts_subtitle')}</p>
              </div>
              <div className="header-actions d-none d-md-flex gap-2">
                <Button color="secondary" outline onClick={() => openTransfer()}>
                  <FontAwesomeIcon icon={faArrowRightArrowLeft} className="me-2" />
                  {t('transfer_title')}
                </Button>
                <Button color="primary" className="btn-custom" onClick={openNewAccount}>
                  <FontAwesomeIcon icon={faPlus} className="me-2" />
                  {t('account_new')}
                </Button>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {loading ? (
        <Card className="dashboard-card border-0 shadow-sm">
          <CardBody>
            <LoadingBlock minHeight={240} />
          </CardBody>
        </Card>
      ) : (
        <>
      <Row className="g-3 mb-4">
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('accounts_totalBalance')}</div>
                <div className={`h4 fw-bold mb-0 ${totalBalance < 0 ? 'text-danger' : 'text-primary'}`}>
                  {formatMoney(totalBalance, currency)}
                </div>
              </div>
              <FontAwesomeIcon icon={faWallet} size="2x" className="text-primary opacity-75" />
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('accountType_bank')}</div>
                <div className="h5 fw-bold mb-0">{formatMoney(totalByType('bank'), currency)}</div>
              </div>
              <FontAwesomeIcon icon={faBuildingColumns} size="2x" className="text-info opacity-75" />
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('dashboard_cash')}</div>
                <div className="h5 fw-bold mb-0 text-warning-emphasis">{formatMoney(totalByType('cash'), currency)}</div>
              </div>
              <FontAwesomeIcon icon={faMoneyBillWave} size="2x" className="text-warning opacity-75" />
            </CardBody>
          </Card>
        </Col>
        <Col lg={3} md={6} xs={6}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted">{t('accountType_savings')}</div>
                <div className="h5 fw-bold mb-0">{formatMoney(totalByType('savings'), currency)}</div>
              </div>
              <FontAwesomeIcon icon={faPiggyBank} size="2x" className="text-primary opacity-75" />
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3">
        {activeAccounts.length === 0 && (
          <Col xs={12}>
            <Card className="border-0 shadow-sm">
              <CardBody className="text-center p-5">
                <p className="text-muted mb-3">{t('accounts_empty')}</p>
                <Button color="primary" onClick={openNewAccount}>
                  <FontAwesomeIcon icon={faPlus} className="me-2" />
                  {t('account_new')}
                </Button>
              </CardBody>
            </Card>
          </Col>
        )}
        {activeAccounts.map((account) => {
          const balance = balances[account._id] || 0;
          const color = account.color || '#3B82F6';
          return (
            <Col lg={4} md={6} xs={12} key={account._id}>
              <Card className="dashboard-card border-0 shadow-sm h-100" style={{ borderTop: `4px solid ${color}` }}>
                <CardBody className="p-4 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div className="d-flex align-items-center gap-3">
                      <span
                        className="d-inline-flex align-items-center justify-content-center rounded-circle"
                        style={{ width: 44, height: 44, backgroundColor: color, color: '#fff' }}
                      >
                        <FontAwesomeIcon icon={iconForType(account.type)} />
                      </span>
                      <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <h5 className="fw-bold mb-0">{account.name}</h5>
                          {account.includeInStats === false && (
                            <span className="badge bg-secondary">{t('account_excludedBadge')}</span>
                          )}
                        </div>
                        <small className="text-muted">
                          {typeLabel(account.type)}{account.institution ? ` · ${account.institution}` : ''}
                        </small>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-1">
                      <Button size="sm" color="light" onClick={() => openEditAccount(account)} title={t('edit')}>
                        <FontAwesomeIcon icon={faPenToSquare} />
                      </Button>
                      <ConfirmDeleteButton deleteFunction={deleteAccountRequest} data={account._id} />
                    </div>
                  </div>
                  <div className={`display-6 fw-bold mb-1 ${balance < 0 ? 'text-danger' : ''}`}>
                    {formatMoney(balance, account.currency || currency)}
                  </div>
                  {account.notes && <p className="text-muted small mb-2">{account.notes}</p>}
                  <div className="mt-auto pt-3">
                    <Button color="secondary" outline size="sm" className="w-100" onClick={() => openTransfer(account._id)}>
                      <FontAwesomeIcon icon={faArrowRightArrowLeft} className="me-2" />
                      {t('account_transfer')}
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </Col>
          );
        })}
      </Row>
        </>
      )}

      <FloatingActionMenu
        items={[
          { key: 'account', label: t('account_new'), icon: faPlus, onClick: openNewAccount },
          { key: 'transfer', label: t('transfer_title'), icon: faArrowRightArrowLeft, onClick: () => openTransfer() },
        ]}
      />
      <AccountModal isOpen={accountModalOpen} toggle={() => setAccountModalOpen(false)} data={editingAccount} />
      <TransferModal
        isOpen={transferOpen}
        toggle={() => setTransferOpen(false)}
        accounts={accounts}
        defaultFromId={transferFromId}
        defaultToId={transferToId}
      />
    </Container>
  );
}
