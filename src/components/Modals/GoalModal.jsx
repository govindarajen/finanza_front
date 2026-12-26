import { useEffect, useMemo, useState } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label, Spinner,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { createGoalRequest, updateGoalRequest } from '../../redux/goals/goalsReducer';
import { computeAccountBalances, formatMoney } from '../../helpers/finance';

const GOAL_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#14B8A6', '#F97316',
];

function parseAmount(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const raw = String(value ?? '').trim().replace(/\s/g, '').replace(',', '.');
  if (raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export default function GoalModal({ isOpen, toggle, goal }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const { goals } = useSelector((state) => state.goals.value);
  const saving = useSelector((state) => state.goals.saving);
  const { accounts } = useSelector((state) => state.accounts.value);
  const { transactions } = useSelector((state) => state.transactions.value);
  const currency = useSelector((state) => state.profile.value.profile?.currency || 'EUR');

  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [note, setNote] = useState('');
  // Map accountId -> allocation amount (as typed string)
  const [allocations, setAllocations] = useState({});

  const editingId = goal?._id ? String(goal._id) : null;

  const balances = useMemo(
    () => computeAccountBalances(accounts, transactions),
    [accounts, transactions]
  );

  const accountIdsInGoal = useMemo(() => (
    new Set((goal?.allocations || []).map((allocation) => String(allocation.accountId)))
  ), [goal]);

  const selectableAccounts = useMemo(
    () => accounts.filter((account) => !account.isArchived || accountIdsInGoal.has(String(account._id))),
    [accounts, accountIdsInGoal]
  );

  const totalBalance = useMemo(
    () => selectableAccounts
      .filter((account) => !account.isArchived)
      .reduce((sum, account) => sum + (balances[String(account._id)] || 0), 0),
    [selectableAccounts, balances]
  );

  // Money already reserved by every other goal, per account and in total.
  const otherAllocations = useMemo(() => {
    const byAccount = {};
    let total = 0;
    goals.forEach((item) => {
      if (editingId && String(item._id) === editingId) return;
      (Array.isArray(item.allocations) ? item.allocations : []).forEach((allocation) => {
        const amount = Number(allocation.amount) || 0;
        const key = String(allocation.accountId);
        byAccount[key] = (byAccount[key] || 0) + amount;
        total += amount;
      });
    });
    return { byAccount, total };
  }, [goals, editingId]);

  const totalAvailableBefore = totalBalance - otherAllocations.total;

  useEffect(() => {
    if (!isOpen) return;
    if (goal?._id) {
      setName(goal.name || '');
      setTargetAmount(goal.targetAmount != null ? String(goal.targetAmount) : '');
      setColor(goal.color || GOAL_COLORS[0]);
      setNote(goal.note || '');
      const next = {};
      (Array.isArray(goal.allocations) ? goal.allocations : []).forEach((allocation) => {
        next[String(allocation.accountId)] = String(allocation.amount ?? '');
      });
      setAllocations(next);
    } else {
      setName('');
      setTargetAmount('');
      setColor(GOAL_COLORS[goals.length % GOAL_COLORS.length]);
      setNote('');
      setAllocations({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, goal]);

  const availableForAccount = (accountId) => (
    (balances[accountId] || 0) - (otherAllocations.byAccount[accountId] || 0)
  );

  const toggleAccount = (accountId, checked) => {
    setAllocations((prev) => {
      if (checked) return { ...prev, [accountId]: prev[accountId] ?? '' };
      const next = { ...prev };
      delete next[accountId];
      return next;
    });
  };

  const setAccountAmount = (accountId, value) => {
    setAllocations((prev) => ({ ...prev, [accountId]: value }));
  };

  const fillAvailable = (accountId) => {
    const available = Math.max(0, availableForAccount(accountId));
    setAccountAmount(accountId, String(Math.round(available * 100) / 100));
  };

  const thisGoalAllocation = useMemo(() => (
    Object.values(allocations).reduce((sum, raw) => {
      const amount = parseAmount(raw);
      return sum + (amount && amount > 0 ? amount : 0);
    }, 0)
  ), [allocations]);

  const restAfter = totalAvailableBefore - thisGoalAllocation;

  const handleSave = () => {
    if (!name.trim()) {
      toast.error(t('objectives_goalsNameRequired'));
      return;
    }
    const target = parseAmount(targetAmount);
    if (target === null || target <= 0) {
      toast.error(t('objectives_goalsTargetRequired'));
      return;
    }

    const list = [];
    for (const [accountId, raw] of Object.entries(allocations)) {
      if (raw === '' || raw === null || raw === undefined) continue;
      const amount = parseAmount(raw);
      if (amount === null || amount < 0) {
        toast.error(t('objectives_goalsInvalidAmount'));
        return;
      }
      if (amount === 0) continue;
      const available = availableForAccount(accountId);
      if (amount > available + 0.005) {
        const account = accounts.find((item) => String(item._id) === accountId);
        toast.error(t('objectives_goalsOverAvailable', {
          account: account?.name || '',
          amount: formatMoney(available, currency),
        }));
        return;
      }
      list.push({ accountId, amount });
    }

    const payload = {
      name: name.trim(),
      targetAmount: target,
      color,
      note: note.trim(),
      allocations: list,
    };

    if (goal?._id) {
      dispatch(updateGoalRequest({ goalId: goal._id, goalData: payload }));
    } else {
      dispatch(createGoalRequest(payload));
    }
    toast.success(t('objectives_goalsSaved'));
    toggle();
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="lg" scrollable>
      <ModalHeader toggle={toggle}>
        {goal?._id ? t('objectives_goalsEdit') : t('objectives_goalsAdd')}
      </ModalHeader>
      <ModalBody>
        <div className="row">
          <FormGroup className="col-md-8">
            <Label>{t('objectives_goalsName')} *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('objectives_goalsNamePlaceholder')}
            />
          </FormGroup>
          <FormGroup className="col-md-4">
            <Label>{t('objectives_goalsTargetAmount')} *</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="0.00"
            />
          </FormGroup>
        </div>

        <FormGroup>
          <Label>{t('objectives_goalsColor')}</Label>
          <div className="d-flex flex-wrap align-items-center gap-2">
            {GOAL_COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                className="goal-color-swatch"
                style={{
                  backgroundColor: swatch,
                  border: color === swatch ? '2px solid var(--fz-text)' : '2px solid transparent',
                }}
                onClick={() => setColor(swatch)}
                aria-label={swatch}
                aria-pressed={color === swatch}
              />
            ))}
            <input
              type="color"
              className="form-control form-control-color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              title={t('objectives_goalsColor')}
            />
          </div>
        </FormGroup>

        <FormGroup>
          <Label>{t('objectives_goalsNote')}</Label>
          <Input
            type="textarea"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </FormGroup>

        <div className="mt-3">
          <Label className="fw-bold mb-1">{t('objectives_goalsAccountsTitle')}</Label>
          <small className="text-muted d-block mb-2">{t('objectives_goalsAccountsHelp')}</small>

          {selectableAccounts.length === 0 ? (
            <p className="text-muted mb-0">{t('objectives_goalsNoAccounts')}</p>
          ) : (
            <div className="d-flex flex-column gap-2">
              {selectableAccounts.map((account) => {
                const accountId = String(account._id);
                const selected = Object.prototype.hasOwnProperty.call(allocations, accountId);
                const available = availableForAccount(accountId);
                const entered = parseAmount(allocations[accountId]);
                const remaining = available - (entered !== null && entered > 0 ? entered : 0);
                const inputId = `goal-account-${accountId}`;
                return (
                  <div
                    key={accountId}
                    className={`p-3 rounded border bg-light ${selected ? 'goal-account-selected' : ''}`}
                  >
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                      <FormGroup check className="mb-0">
                        <Input
                          id={inputId}
                          type="checkbox"
                          checked={selected}
                          onChange={(e) => toggleAccount(accountId, e.target.checked)}
                        />
                        <Label check htmlFor={inputId} className="fw-semibold mb-0">
                          <span
                            className="d-inline-block rounded-circle me-2"
                            style={{ width: 10, height: 10, backgroundColor: account.color || '#3B82F6' }}
                          />
                          {account.name}
                          {account.isArchived && (
                            <span className="badge bg-secondary ms-2">
                              {t('objectives_goalsArchivedAccount')}
                            </span>
                          )}
                        </Label>
                      </FormGroup>
                      <div className="small text-muted">
                        {t('objectives_goalsAccountBalance', {
                          amount: formatMoney(balances[accountId] || 0, currency),
                        })}
                        {' · '}
                        <span className={available < 0 ? 'text-danger fw-semibold' : ''}>
                          {t('objectives_goalsAccountAvailable', {
                            amount: formatMoney(available, currency),
                          })}
                        </span>
                      </div>
                    </div>

                    {selected && (
                      <div className="d-flex flex-wrap align-items-center gap-2 mt-2 ps-4">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          className="goal-allocation-input"
                          value={allocations[accountId] ?? ''}
                          onChange={(e) => setAccountAmount(accountId, e.target.value)}
                          placeholder={t('objectives_goalsAllocationPlaceholder')}
                          aria-label={t('objectives_goalsAmountForAccount', { account: account.name })}
                        />
                        <Button
                          type="button"
                          size="sm"
                          color="light"
                          onClick={() => fillAvailable(accountId)}
                        >
                          {t('objectives_goalsUseAvailable')}
                        </Button>
                        <small className={remaining < -0.005 ? 'text-danger fw-semibold' : 'text-muted'}>
                          {t('objectives_goalsAccountRest', {
                            amount: formatMoney(remaining, currency),
                          })}
                        </small>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-3 rounded border bg-light mt-3">
          <div className="fw-semibold small mb-2">{t('objectives_goalsSummaryTitle')}</div>
          <div className="d-flex justify-content-between small py-1">
            <span className="text-muted">{t('objectives_goalsTotalBalance')}</span>
            <span className="fw-semibold">{formatMoney(totalBalance, currency)}</span>
          </div>
          <div className="d-flex justify-content-between small py-1">
            <span className="text-muted">{t('objectives_goalsOtherAllocated')}</span>
            <span className="fw-semibold">-{formatMoney(otherAllocations.total, currency)}</span>
          </div>
          <div className="d-flex justify-content-between small py-1 border-top">
            <span className="text-muted">{t('objectives_goalsThisAllocation')}</span>
            <span className="fw-semibold">{formatMoney(thisGoalAllocation, currency)}</span>
          </div>
          <div className="d-flex justify-content-between small py-1 border-top">
            <span className="text-muted">{t('objectives_goalsRestAfter')}</span>
            <span className={`fw-bold ${restAfter < -0.005 ? 'text-danger' : 'text-success'}`}>
              {formatMoney(restAfter, currency)}
            </span>
          </div>
        </div>
      </ModalBody>
      <ModalFooter className="d-flex justify-content-end gap-2">
        <Button color="secondary" onClick={toggle}>{t('cancel')}</Button>
        <Button color="primary" disabled={saving} onClick={handleSave}>
          {saving && <Spinner size="sm" className="me-2" />}
          {t('save')}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
