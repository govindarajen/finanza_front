import { useEffect, useState } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import moment from 'moment';
import { dictionary } from '../../helpers/dictionary';
import { todayStr } from '../../helpers/finance';
import {
  createRecurringRequest,
  updateRecurringRequest,
  deleteRecurringRequest,
} from '../../redux/recurring/recurringReducer';
import DeleteDropDown from '../ui/deleteDropDown';

export default function RecurringModal({ isOpen, toggle, data, defaultType = 'expense' }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { accounts } = useSelector((state) => state.accounts.value);
  const { categories } = useSelector((state) => state.categories.value);
  const { loading } = useSelector((state) => state.recurring);

  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const [type, setType] = useState('expense');
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('monthly');
  const [dayOfMonth, setDayOfMonth] = useState(1);
  const [monthOfYear, setMonthOfYear] = useState(1);
  const [startDate, setStartDate] = useState(todayStr());
  const [endDate, setEndDate] = useState('');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [active, setActive] = useState(true);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIsDeleteOpen(false);
    if (data?._id) {
      const mode = data.type || 'expense';
      setType(mode);
      setLabel(data.label || '');
      setAmount(data.amount ?? '');
      setFrequency(data.frequency || 'monthly');
      setDayOfMonth(data.dayOfMonth || 1);
      setMonthOfYear(data.monthOfYear || 1);
      setStartDate(String(data.startDate || todayStr()).slice(0, 10));
      setEndDate(data.endDate ? String(data.endDate).slice(0, 10) : '');
      setAccountId(data.accountId || '');
      const savedTo = data.toAccountId || '';
      setToAccountId(savedTo);
      if (mode === 'transfer' && (!savedTo || savedTo === data.accountId)) {
        const other = activeAccounts.find((account) => account._id !== data.accountId)?._id || '';
        setToAccountId(other);
      }
      setCategoryId(data.categoryId || '');
      setNote(data.note || '');
      setActive(data.active !== false);
    } else {
      const now = moment();
      const mode = defaultType || 'expense';
      const first = activeAccounts[0]?._id || '';
      setType(mode);
      setLabel('');
      setAmount('');
      setFrequency('monthly');
      setDayOfMonth(now.date());
      setMonthOfYear(now.month() + 1);
      setStartDate(todayStr());
      setEndDate('');
      setAccountId(first);
      setToAccountId(
        mode === 'transfer'
          ? (activeAccounts.find((account) => account._id !== first)?._id || '')
          : ''
      );
      setCategoryId('');
      setNote('');
      setActive(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, data, defaultType]);

  // Auto-select accounts once loaded if the modal was opened before accounts/categories arrived.
  useEffect(() => {
    if (!isOpen || data?._id) return;
    const active = accounts.filter((account) => !account.isArchived);
    if (active.length === 0) return;
    let source = accountId;
    if (!source || !active.some((account) => account._id === source)) {
      source = active[0]._id;
      setAccountId(source);
    }
    if (type === 'transfer') {
      const hasValidDest = active.some((account) => account._id === toAccountId) && toAccountId !== source;
      if (!hasValidDest) {
        setToAccountId(active.find((account) => account._id !== source)?._id || '');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accounts, isOpen, data, type]);

  const availableCategories = categories.filter((category) => category.kind === type);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setCategoryId('');
    if (nextType === 'transfer') {
      if (!toAccountId || toAccountId === accountId) {
        setToAccountId(activeAccounts.find((account) => account._id !== accountId)?._id || '');
      }
    }
  };

  const handleAccountChange = (nextAccountId) => {
    setAccountId(nextAccountId);
    if (type === 'transfer' && (!toAccountId || toAccountId === nextAccountId)) {
      setToAccountId(activeAccounts.find((account) => account._id !== nextAccountId)?._id || '');
    }
  };

  const handleSave = () => {
    if (!label.trim()) {
      toast.error(t('labelRequired'));
      return;
    }
    if (!Number(amount) || Number(amount) <= 0) {
      toast.error(t('amountRequired'));
      return;
    }
    if (!accountId) {
      toast.error(t('accountRequired'));
      return;
    }
    if (type === 'transfer') {
      if (!toAccountId) {
        toast.error(t('recurring_transferDestinationRequired'));
        return;
      }
      if (toAccountId === accountId) {
        toast.error(t('recurring_transferSameAccount'));
        return;
      }
    }
    if (!startDate) {
      toast.error(t('dateRequired'));
      return;
    }
    const payload = {
      label: label.trim(),
      amount: Number(amount),
      type,
      frequency,
      dayOfMonth: Number(dayOfMonth) || 1,
      monthOfYear: Number(monthOfYear) || 1,
      startDate,
      endDate: endDate || null,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : null,
      categoryId: type === 'transfer' ? null : (categoryId || null),
      note,
      active,
    };
    if (data?._id) {
      dispatch(updateRecurringRequest({ recurringId: data._id, recurringData: payload }));
    } else {
      dispatch(createRecurringRequest(payload));
    }
    toast.success(t('recurring_saved'));
    toggle();
  };

  const placeholder = type === 'income'
    ? t('recurring_salaryPlaceholder')
    : type === 'transfer'
      ? t('recurring_transferPlaceholder')
      : t('recurring_expensePlaceholder');

  const modalTitle = data?._id
    ? t('recurring_edit')
    : type === 'transfer'
      ? t('recurring_new_transfer')
      : type === 'income'
        ? t('recurring_new_income')
        : t('recurring_new_expense');

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="lg">
      <ModalHeader toggle={toggle}>{modalTitle}</ModalHeader>
      <ModalBody>
        <FormGroup>
          <Label>{t('type')}</Label>
          <Input type="select" value={type} onChange={(e) => handleTypeChange(e.target.value)}>
            <option value="expense">{t('txType_expense')}</option>
            <option value="income">{t('txType_income')}</option>
            <option value="transfer">{t('txType_transfer')}</option>
          </Input>
        </FormGroup>
        <FormGroup>
          <Label>{t('label')} *</Label>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={placeholder} />
        </FormGroup>
        <div className="row">
          <FormGroup className="col-6">
            <Label>{t('amount')} *</Label>
            <Input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
          </FormGroup>
          <FormGroup className="col-6">
            <Label>{t('recurring_frequency')}</Label>
            <Input type="select" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              {dictionary.frequencies.map((item) => (
                <option key={item.value} value={item.value}>{t(item.labelKey)}</option>
              ))}
            </Input>
          </FormGroup>
        </div>
        {frequency !== 'weekly' && (
          <div className="row">
            {frequency === 'yearly' && (
              <FormGroup className="col-6">
                <Label>{t('recurring_monthOfYear')}</Label>
                <Input type="select" value={monthOfYear} onChange={(e) => setMonthOfYear(e.target.value)}>
                  {moment.months().map((monthName, index) => (
                    <option key={index + 1} value={index + 1}>{t(`month_${index + 1}`)}</option>
                  ))}
                </Input>
              </FormGroup>
            )}
            <FormGroup className="col-6">
              <Label>{t('recurring_day')}</Label>
              <Input type="number" min="1" max="31" value={dayOfMonth} onChange={(e) => setDayOfMonth(e.target.value)} />
            </FormGroup>
          </div>
        )}
        <div className="row">
          <FormGroup className="col-6">
            <Label>{t('recurring_startDate')} *</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </FormGroup>
          <FormGroup className="col-6">
            <Label>{t('recurring_endDate')}</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </FormGroup>
        </div>
        <div className="row">
          <FormGroup className={type === 'transfer' ? 'col-12 col-md-6' : 'col-12'}>
            <Label>{type === 'transfer' ? t('recurring_fromAccount') : t('account')} *</Label>
            <Input type="select" value={accountId} onChange={(e) => handleAccountChange(e.target.value)}>
              <option value="">{t('selectAccount')}</option>
              {activeAccounts.map((account) => (
                <option key={account._id} value={account._id}>{account.name}</option>
              ))}
            </Input>
          </FormGroup>
          {type === 'transfer' && (
            <FormGroup className="col-12 col-md-6">
              <Label>{t('recurring_toAccount')} *</Label>
              <Input type="select" value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
                <option value="">{t('selectAccount')}</option>
                {activeAccounts
                  .filter((account) => account._id !== accountId)
                  .map((account) => (
                    <option key={account._id} value={account._id}>{account.name}</option>
                  ))}
              </Input>
            </FormGroup>
          )}
        </div>
        {type !== 'transfer' && (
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
        <FormGroup switch>
          <Input type="switch" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <Label check>{t('recurring_active')}</Label>
        </FormGroup>
      </ModalBody>
      <ModalFooter className="d-flex justify-content-between">
        <div>
          {data?._id && (
            <DeleteDropDown
              direction="up"
              deleteFunction={deleteRecurringRequest}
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
