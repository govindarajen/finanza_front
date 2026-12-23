import { useEffect, useState } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { dictionary } from '../../helpers/dictionary';
import { createAccountRequest, updateAccountRequest, deleteAccountRequest } from '../../redux/accounts/accountsReducer';
import DeleteDropDown from '../ui/deleteDropDown';

export default function AccountModal({ isOpen, toggle, data }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { loading } = useSelector((state) => state.accounts);
  const currency = useSelector((state) => state.profile.value.profile?.currency || 'EUR');

  const [name, setName] = useState('');
  const [type, setType] = useState('bank');
  const [institution, setInstitution] = useState('');
  const [initialBalance, setInitialBalance] = useState(0);
  const [color, setColor] = useState('#3B82F6');
  const [notes, setNotes] = useState('');
  const [includeInStats, setIncludeInStats] = useState(true);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIsDeleteOpen(false);
    if (data?._id) {
      setName(data.name || '');
      setType(data.type || 'bank');
      setInstitution(data.institution || '');
      setInitialBalance(data.initialBalance ?? 0);
      setColor(data.color || '#3B82F6');
      setNotes(data.notes || '');
      setIncludeInStats(data.includeInStats !== false);
    } else {
      setName('');
      setType('bank');
      setInstitution('');
      setInitialBalance(0);
      setColor('#3B82F6');
      setNotes('');
      setIncludeInStats(true);
    }
  }, [isOpen, data]);

  const handleTypeChange = (value) => {
    setType(value);
    const found = dictionary.accountTypes.find((item) => item.value === value);
    if (found && !data?._id) setColor(found.color);
  };

  const handleSave = () => {
    if (!name.trim()) {
      toast.error(t('account_nameRequired'));
      return;
    }
    const payload = {
      name: name.trim(),
      type,
      institution: institution.trim(),
      initialBalance: Number(initialBalance) || 0,
      currency,
      color,
      notes,
      includeInStats,
    };
    if (data?._id) {
      dispatch(updateAccountRequest({ accountId: data._id, accountData: payload }));
    } else {
      dispatch(createAccountRequest(payload));
    }
    toast.success(t('account_saved'));
    toggle();
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="lg">
      <ModalHeader toggle={toggle}>
        {data?._id ? t('account_edit') : t('account_new')}
      </ModalHeader>
      <ModalBody>
        <FormGroup>
          <Label>{t('name')} *</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('account_namePlaceholder')} />
        </FormGroup>
        <FormGroup>
          <Label>{t('account_type')}</Label>
          <Input type="select" value={type} onChange={(e) => handleTypeChange(e.target.value)}>
            {dictionary.accountTypes.map((item) => (
              <option key={item.value} value={item.value}>{t(item.labelKey)}</option>
            ))}
          </Input>
        </FormGroup>
        <FormGroup>
          <Label>{t('account_institution')}</Label>
          <Input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Crédit Agricole..." />
        </FormGroup>
        <FormGroup>
          <Label>{t('account_initialBalance')}</Label>
          <Input type="number" step="0.01" value={initialBalance} onChange={(e) => setInitialBalance(e.target.value)} />
        </FormGroup>
        <FormGroup>
          <Label>{t('color')}</Label>
          <div className="d-flex align-items-center gap-2">
            <input type="color" className="form-control form-control-color" value={color} onChange={(e) => setColor(e.target.value)} />
            <Input value={color} onChange={(e) => setColor(e.target.value)} />
          </div>
        </FormGroup>
        <FormGroup>
          <Label>{t('note')}</Label>
          <Input type="textarea" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormGroup>
        <FormGroup switch className="mt-2">
          <Input
            type="switch"
            id="accountIncludeStats"
            checked={includeInStats}
            onChange={(e) => setIncludeInStats(e.target.checked)}
          />
          <Label check htmlFor="accountIncludeStats">{t('account_includeInStats')}</Label>
        </FormGroup>
        <small className="text-muted d-block">{t('account_includeInStatsHelp')}</small>
      </ModalBody>
      <ModalFooter className="d-flex justify-content-between">
        <div>
          {data?._id && (
            <DeleteDropDown
              direction="up"
              deleteFunction={deleteAccountRequest}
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
