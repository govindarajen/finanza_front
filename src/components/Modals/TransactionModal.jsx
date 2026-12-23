import { useEffect, useState } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { todayStr } from '../../helpers/finance';
import {
  createTransactionRequest,
  updateTransactionRequest,
  deleteTransactionRequest,
} from '../../redux/transactions/transactionsReducer';
import DeleteDropDown from '../ui/deleteDropDown';

export default function TransactionModal({ isOpen, toggle, data, defaultType = 'expense' }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { accounts } = useSelector((state) => state.accounts.value);
  const { categories } = useSelector((state) => state.categories.value);
  const { loading } = useSelector((state) => state.transactions);

  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const [type, setType] = useState('expense');
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayStr());
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIsDeleteOpen(false);
    if (data?._id) {
      setType(data.type || 'expense');
      setLabel(data.label || '');
      setAmount(data.amount ?? '');
      setDate(String(data.date || todayStr()).slice(0, 10));
      setAccountId(data.accountId || '');
      setToAccountId(data.toAccountId || '');
      setCategoryId(data.categoryId || '');
      setNote(data.note || '');
    } else {
      const nextType = defaultType || 'expense';
      const firstAccount = activeAccounts[0]?._id || '';
      const secondAccount = activeAccounts.find((account) => account._id !== firstAccount)?._id || '';
      setType(nextType);
      setLabel('');
      setAmount('');
      setDate(todayStr());
      setAccountId(firstAccount);
      setToAccountId(nextType === 'transfer' ? secondAccount : '');
      setCategoryId('');
      setNote('');
    }
  }, [isOpen, data, defaultType]);

  useEffect(() => {
    // If the modal was opened before accounts finished loading, auto-select
    // the first account (and destination for a transfer) once they arrive.
    if (!isOpen || data?._id) return;
    const active = accounts.filter((account) => !account.isArchived);
    if (active.length === 0) return;
    if (!accountId) {
      setAccountId(active[0]._id);
    }
    if (type === 'transfer' && !toAccountId) {
      const from = accountId || active[0]._id;
      const second = active.find((account) => account._id !== from);
      if (second) setToAccountId(second._id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accounts, isOpen, data, type]);

  const availableCategories = categories.filter((category) => category.kind === type);

  const handleSave = () => {
    const trimmedLabel = label.trim();
    if (!Number(amount) || Number(amount) <= 0) {
      toast.error(t('amountRequired'));
      return;
    }
    if (!date) {
      toast.error(t('dateRequired'));
      return;
    }
    if (!accountId) {
      toast.error(t('accountRequired'));
      return;
    }
    if (type === 'transfer') {
      if (!toAccountId || toAccountId === accountId) {
        toast.error(t('transfer_sameAccountError'));
        return;
      }
    } else if (!trimmedLabel) {
      toast.error(t('labelRequired'));
      return;
    }

    const payload = {
      label: trimmedLabel || t('txType_transfer'),
      amount: Number(amount),
      type,
      date,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : null,
      categoryId: type === 'transfer' ? null : (categoryId || null),
      note,
    };

    if (data?._id) {
      dispatch(updateTransactionRequest({ transactionId: data._id, transactionData: payload }));
    } else {
      dispatch(createTransactionRequest(payload));
    }
    toast.success(t('transaction_saved'));
    toggle();
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="lg">
      <ModalHeader toggle={toggle}>
        {data?._id ? t('transaction_edit') : t('transaction_new')}
      </ModalHeader>
      <ModalBody>
        <FormGroup>
          <Label>{t('type')}</Label>
          <Input type="select" value={type} onChange={(e) => { setType(e.target.value); setCategoryId(''); }}>
            <option value="expense">{t('txType_expense')}</option>
            <option value="income">{t('txType_income')}</option>
            <option value="transfer">{t('txType_transfer')}</option>
          </Input>
        </FormGroup>
        {type !== 'transfer' && (
          <FormGroup>
            <Label>{t('label')} *</Label>
            <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t('transaction_labelPlaceholder')} />
          </FormGroup>
        )}
        <div className="row">
          <FormGroup className="col-6">
            <Label>{t('amount')} *</Label>
            <Input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
          </FormGroup>
          <FormGroup className="col-6">
            <Label>{t('date')} *</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </FormGroup>
        </div>
        <FormGroup>
          <Label>{type === 'transfer' ? t('transfer_from') : t('account')}</Label>
          <Input type="select" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            <option value="">{t('selectAccount')}</option>
            {activeAccounts.map((account) => (
              <option key={account._id} value={account._id}>{account.name}</option>
            ))}
          </Input>
        </FormGroup>
        {type === 'transfer' ? (
          <FormGroup>
            <Label>{t('transfer_to')}</Label>
            <Input type="select" value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
              <option value="">{t('selectAccount')}</option>
              {activeAccounts.filter((account) => account._id !== accountId).map((account) => (
                <option key={account._id} value={account._id}>{account.name}</option>
              ))}
            </Input>
          </FormGroup>
        ) : (
          <FormGroup>
            <Label>{t('category')}</Label>
            <Input type="select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">{t('noneCategory')}</option>
              {availableCategories.map((category) => (
                <option key={category._id} value={category._id}>{category.name}</option>
              ))}
            </Input>
          </FormGroup>
        )}
        <FormGroup>
          <Label>{t('note')}</Label>
          <Input type="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </FormGroup>
      </ModalBody>
      <ModalFooter className="d-flex justify-content-between">
        <div>
          {data?._id && (
            <DeleteDropDown
              direction="up"
              deleteFunction={deleteTransactionRequest}
              data={data._id}
              isOpen={isDeleteOpen}
              toggle={() => setIsDeleteOpen((prev) => !prev)}
              afterDelete={toggle}
            />
          )}
        </div>
        <div className="d-flex gap-2">
          <Button color="secondary" onClick={toggle}>{t('cancel')}</Button>
          <Button color="primary" disabled={loading} onClick={handleSave}>{t('save')}</Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}
