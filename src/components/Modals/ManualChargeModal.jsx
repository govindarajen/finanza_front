import { useEffect, useState } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label, Spinner,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowTrendDown, faArrowTrendUp } from '@fortawesome/free-solid-svg-icons';
import {
  createManualChargeRequest,
  updateManualChargeRequest,
} from '../../redux/manualCharges/manualChargesReducer';

function parseAmount(value) {
  const raw = String(value ?? '').trim().replace(/\s/g, '').replace(',', '.');
  if (raw === '') return NaN;
  return Number(raw);
}

export default function ManualChargeModal({ isOpen, toggle, data, defaultType = 'expense' }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const { accounts } = useSelector((state) => state.accounts.value);
  const { categories } = useSelector((state) => state.categories.value);
  const saving = useSelector((state) => state.manualCharges.saving);

  const [type, setType] = useState('expense');
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');

  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const availableCategories = categories.filter((category) => category.kind === type);

  const handleTypeChange = (nextType) => {
    if (nextType === type) return;
    setType(nextType);
    setCategoryId('');
  };

  useEffect(() => {
    if (!isOpen) return;
    if (data?._id) {
      setType(data.type === 'income' ? 'income' : 'expense');
      setLabel(data.label || '');
      setAmount(data.amount != null ? String(data.amount) : '');
      setAccountId(data.accountId ? String(data.accountId) : '');
      setCategoryId(data.categoryId ? String(data.categoryId) : '');
      setNote(data.note || '');
    } else {
      setType(defaultType === 'income' ? 'income' : 'expense');
      setLabel('');
      setAmount('');
      setAccountId(activeAccounts[0]?._id ? String(activeAccounts[0]._id) : '');
      setCategoryId('');
      setNote('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, data, defaultType]);

  // Select a default account if the list loads after the modal opened.
  useEffect(() => {
    if (!isOpen || data?._id) return;
    if (activeAccounts.length === 0) return;
    if (!accountId || !activeAccounts.some((account) => String(account._id) === String(accountId))) {
      setAccountId(String(activeAccounts[0]._id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, data, accounts]);

  const handleSave = () => {
    if (!label.trim()) {
      toast.error(t('manualCharges_labelRequired'));
      return;
    }
    const parsedAmount = parseAmount(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error(t('manualCharges_amountRequired'));
      return;
    }
    if (!accountId) {
      toast.error(t('manualCharges_accountRequired'));
      return;
    }

    const payload = {
      label: label.trim(),
      amount: parsedAmount,
      type,
      accountId,
      categoryId: categoryId || null,
      note: note.trim(),
    };

    if (data?._id) {
      dispatch(updateManualChargeRequest({ chargeId: data._id, chargeData: payload }));
    } else {
      dispatch(createManualChargeRequest(payload));
    }
    toast.success(t('manualCharges_saved'));
    toggle();
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="lg">
      <ModalHeader toggle={toggle}>
        {data?._id
          ? t('manualCharges_edit')
          : (type === 'income' ? t('manualCharges_addIncome') : t('manualCharges_add'))}
      </ModalHeader>
      <ModalBody>
        <div className="d-flex gap-2 mb-3">
          <Button
            type="button"
            color={type === 'expense' ? 'danger' : 'light'}
            outline={type !== 'expense'}
            className="flex-fill"
            onClick={() => handleTypeChange('expense')}
          >
            <FontAwesomeIcon icon={faArrowTrendDown} className="me-2" />
            {t('txType_expense')}
          </Button>
          <Button
            type="button"
            color={type === 'income' ? 'success' : 'light'}
            outline={type !== 'income'}
            className="flex-fill"
            onClick={() => handleTypeChange('income')}
          >
            <FontAwesomeIcon icon={faArrowTrendUp} className="me-2" />
            {t('txType_income')}
          </Button>
        </div>
        <div className="row">
          <FormGroup className="col-md-7">
            <Label>{t('label')} *</Label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t('manualCharges_labelPlaceholder')}
            />
          </FormGroup>
          <FormGroup className="col-md-5">
            <Label>{t('amount')} *</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </FormGroup>
        </div>
        <div className="row">
          <FormGroup className="col-md-6">
            <Label>{t('account')} *</Label>
            <Input
              type="select"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              <option value="">—</option>
              {activeAccounts.map((account) => (
                <option key={account._id} value={account._id}>{account.name}</option>
              ))}
            </Input>
          </FormGroup>
          <FormGroup className="col-md-6">
            <Label>{t('category')}</Label>
            <Input
              type="select"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">{t('noneCategory')}</option>
              {availableCategories.map((category) => (
                <option key={category._id} value={category._id}>{category.name}</option>
              ))}
            </Input>
          </FormGroup>
        </div>
        <FormGroup>
          <Label>{t('note')}</Label>
          <Input
            type="textarea"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </FormGroup>
      </ModalBody>
      <ModalFooter className="d-flex justify-content-end gap-2">
        <Button color="secondary" onClick={toggle}>{t('cancel')}</Button>
        <Button color="warning" disabled={saving} onClick={handleSave}>
          {saving && <Spinner size="sm" className="me-2" />}
          {t('save')}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
