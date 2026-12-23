import { useEffect, useState } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label,
} from 'reactstrap';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { todayStr } from '../../helpers/finance';
import { createTransactionRequest } from '../../redux/transactions/transactionsReducer';

export default function TransferModal({ isOpen, toggle, accounts = [], defaultFromId, defaultToId }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayStr());
  const [label, setLabel] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const from = defaultFromId || activeAccounts[0]?._id || '';
    const preferredTo = defaultToId && defaultToId !== from ? defaultToId : '';
    const to = preferredTo || activeAccounts.find((account) => account._id !== from)?._id || '';
    setFromAccountId(from);
    setToAccountId(to);
    setAmount('');
    setDate(todayStr());
    setLabel('');
    setNote('');
    // `accounts.length` ensures the effect re-runs when accounts finish loading
    // after the modal was opened (without resetting on every render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, defaultFromId, defaultToId, accounts.length]);

  const handleFromChange = (value) => {
    setFromAccountId(value);
    if (toAccountId === value) {
      const other = activeAccounts.find((account) => account._id !== value)?._id || '';
      setToAccountId(other);
    }
  };

  const handleSave = () => {
    if (!fromAccountId || !toAccountId) {
      toast.error(t('transfer_accountsRequired'));
      return;
    }
    if (fromAccountId === toAccountId) {
      toast.error(t('transfer_sameAccountError'));
      return;
    }
    if (!Number(amount) || Number(amount) <= 0) {
      toast.error(t('amountRequired'));
      return;
    }
    dispatch(createTransactionRequest({
      label: label.trim() || t('txType_transfer'),
      amount: Number(amount),
      type: 'transfer',
      date,
      accountId: fromAccountId,
      toAccountId,
      categoryId: null,
      note,
    }));
    toast.success(t('transfer_saved'));
    toggle();
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="lg">
      <ModalHeader toggle={toggle}>{t('transfer_title')}</ModalHeader>
      <ModalBody>
        <FormGroup>
          <Label>{t('transfer_from')}</Label>
          <Input type="select" value={fromAccountId} onChange={(e) => handleFromChange(e.target.value)}>
            <option value="">{t('selectAccount')}</option>
            {activeAccounts.map((account) => (
              <option key={account._id} value={account._id}>{account.name}</option>
            ))}
          </Input>
        </FormGroup>
        <FormGroup>
          <Label>{t('transfer_to')}</Label>
          <Input type="select" value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
            <option value="">{t('selectAccount')}</option>
            {activeAccounts.filter((account) => account._id !== fromAccountId).map((account) => (
              <option key={account._id} value={account._id}>{account.name}</option>
            ))}
          </Input>
        </FormGroup>
        <FormGroup>
          <Label>{t('amount')} *</Label>
          <Input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
        </FormGroup>
        <FormGroup>
          <Label>{t('date')}</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </FormGroup>
        <FormGroup>
          <Label>{t('label')}</Label>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t('txType_transfer')} />
        </FormGroup>
        <FormGroup>
          <Label>{t('note')}</Label>
          <Input type="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </FormGroup>
      </ModalBody>
      <ModalFooter>
        <Button color="secondary" onClick={toggle}>{t('cancel')}</Button>
        <Button color="primary" onClick={handleSave}>{t('transfer_confirm')}</Button>
      </ModalFooter>
    </Modal>
  );
}
