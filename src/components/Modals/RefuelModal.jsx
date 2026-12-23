import { useEffect, useRef, useState } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import moment from 'moment';
import { todayStr, formatMoney } from '../../helpers/finance';
import {
  createRefuelRequest,
  updateRefuelRequest,
  deleteRefuelRequest,
} from '../../redux/vehicles/vehiclesReducer';
import DeleteDropDown from '../ui/deleteDropDown';

const FUEL_TYPES = ['SP98', 'SP95', 'SP95-E10', 'E85', 'Gazole', 'GPL', 'Autre'];

export default function RefuelModal({
  isOpen, toggle, data, vehicle, defaultOdometer,
}) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { accounts } = useSelector((state) => state.accounts.value);
  const { categories } = useSelector((state) => state.categories.value);
  const { profile } = useSelector((state) => state.profile.value);
  const { saving } = useSelector((state) => state.vehicles);
  const currency = profile?.currency || 'EUR';

  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const expenseCategories = categories.filter((category) => category.kind === 'expense');

  const [date, setDate] = useState(todayStr());
  const [time, setTime] = useState('');
  const [fuelType, setFuelType] = useState('SP98');
  const [odometer, setOdometer] = useState('');
  const [liters, setLiters] = useState('');
  const [totalCost, setTotalCost] = useState('');
  const [pricePerLiter, setPricePerLiter] = useState('');
  const [fullTank, setFullTank] = useState(true);
  const [missedPrevious, setMissedPrevious] = useState(false);
  const [station, setStation] = useState('');
  const [notes, setNotes] = useState('');
  const [addToExpenses, setAddToExpenses] = useState(true);
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const lastEditedRef = useRef('');
  const previousFieldRef = useRef('');

  const defaultAccountId = () => {
    const active = activeAccounts;
    return (active.find((account) => account.type === 'bank') || active[0])?._id || '';
  };
  const defaultCategoryId = () => {
    const fuel = expenseCategories.find((category) => /carburant|fuel|essence/i.test(category.name || ''));
    return (fuel || expenseCategories[0])?._id || '';
  };
  const defaultFuelType = () => {
    const vehicleFuel = String(vehicle?.fuelType || '');
    if (vehicleFuel && !/essence|gasoline|petrol/i.test(vehicleFuel) && FUEL_TYPES.includes(vehicleFuel)) {
      return vehicleFuel;
    }
    return 'SP98';
  };
  const fuelTypeOptions = Array.from(new Set([
    ...FUEL_TYPES,
    defaultFuelType(),
    data?.fuelType || '',
  ].filter(Boolean)));

  useEffect(() => {
    if (!isOpen) return;
    setIsDeleteOpen(false);
    lastEditedRef.current = '';
    previousFieldRef.current = '';
    if (data?._id) {
      setDate(String(data.date || todayStr()).slice(0, 10));
      setTime(data.time || '');
      setFuelType(data.fuelType || defaultFuelType());
      setOdometer(data.odometer ?? '');
      setLiters(data.liters ?? '');
      setTotalCost(data.totalCost ?? '');
      setPricePerLiter(data.pricePerLiter ?? '');
      setFullTank(data.fullTank !== false);
      setMissedPrevious(Boolean(data.missedPrevious));
      setStation(data.station || '');
      setNotes(data.notes || '');
      setAddToExpenses(Boolean(data.transactionId));
      setAccountId(data.expenseAccountId || defaultAccountId());
      setCategoryId(data.expenseCategoryId || defaultCategoryId());
    } else {
      setDate(todayStr());
      setTime(moment().format('HH:mm'));
      setFuelType(defaultFuelType());
      setOdometer(defaultOdometer ?? '');
      setLiters('');
      setTotalCost('');
      setPricePerLiter('');
      setFullTank(true);
      setMissedPrevious(false);
      setStation('');
      setNotes('');
      setAddToExpenses(true);
      setAccountId(defaultAccountId());
      setCategoryId(defaultCategoryId());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, data, defaultOdometer]);

  // Defaults can arrive after opening (accounts/categories loading).
  useEffect(() => {
    if (!isOpen) return;
    if (!accountId && activeAccounts.length > 0) setAccountId(defaultAccountId());
    if (!categoryId && expenseCategories.length > 0) setCategoryId(defaultCategoryId());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, accounts, categories]);

  const computedPricePerLiter = Number(liters) > 0 && Number(totalCost) > 0
    ? Number(totalCost) / Number(liters)
    : null;

  const roundTo = (value, decimals) => Number(value.toFixed(decimals));

  // The three fields follow total = litres × price/L. While typing multiple
  // characters in the same field, `previousFieldRef` remembers the other
  // field that was edited before, so derived values never become the anchor.
  const beginEdit = (field) => {
    if (lastEditedRef.current && lastEditedRef.current !== field) {
      previousFieldRef.current = lastEditedRef.current;
    } else if (!lastEditedRef.current) {
      previousFieldRef.current = '';
    }
    lastEditedRef.current = field;
    return previousFieldRef.current;
  };

  const handleLitersChange = (raw) => {
    setLiters(raw);
    const anchor = beginEdit('liters');
    const nextLiters = Number(raw);
    const currentTotal = Number(totalCost);
    const currentPrice = Number(pricePerLiter);
    if (!Number.isFinite(nextLiters) || nextLiters <= 0) return;
    if (anchor === 'total') {
      if (Number.isFinite(currentTotal) && currentTotal > 0) {
        setPricePerLiter(String(roundTo(currentTotal / nextLiters, 3)));
      }
    } else if (anchor === 'price') {
      if (Number.isFinite(currentPrice) && currentPrice > 0) {
        setTotalCost(String(roundTo(nextLiters * currentPrice, 2)));
      }
    } else if (Number.isFinite(currentPrice) && currentPrice > 0) {
      setTotalCost(String(roundTo(nextLiters * currentPrice, 2)));
    } else if (Number.isFinite(currentTotal) && currentTotal > 0) {
      setPricePerLiter(String(roundTo(currentTotal / nextLiters, 3)));
    }
  };

  const handleTotalCostChange = (raw) => {
    setTotalCost(raw);
    const anchor = beginEdit('total');
    const nextTotal = Number(raw);
    const currentLiters = Number(liters);
    const currentPrice = Number(pricePerLiter);
    if (!Number.isFinite(nextTotal) || nextTotal <= 0) return;
    if (anchor === 'price') {
      if (Number.isFinite(currentPrice) && currentPrice > 0) {
        setLiters(String(roundTo(nextTotal / currentPrice, 3)));
      }
    } else if (anchor === 'liters') {
      if (Number.isFinite(currentLiters) && currentLiters > 0) {
        setPricePerLiter(String(roundTo(nextTotal / currentLiters, 3)));
      }
    } else if (Number.isFinite(currentLiters) && currentLiters > 0) {
      setPricePerLiter(String(roundTo(nextTotal / currentLiters, 3)));
    } else if (Number.isFinite(currentPrice) && currentPrice > 0) {
      setLiters(String(roundTo(nextTotal / currentPrice, 3)));
    }
  };

  const handlePricePerLiterChange = (raw) => {
    setPricePerLiter(raw);
    const anchor = beginEdit('price');
    const nextPrice = Number(raw);
    const currentLiters = Number(liters);
    const currentTotal = Number(totalCost);
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) return;
    if (anchor === 'total') {
      if (Number.isFinite(currentTotal) && currentTotal > 0) {
        setLiters(String(roundTo(currentTotal / nextPrice, 3)));
      }
    } else if (anchor === 'liters') {
      if (Number.isFinite(currentLiters) && currentLiters > 0) {
        setTotalCost(String(roundTo(currentLiters * nextPrice, 2)));
      }
    } else if (Number.isFinite(currentLiters) && currentLiters > 0) {
      setTotalCost(String(roundTo(currentLiters * nextPrice, 2)));
    } else if (Number.isFinite(currentTotal) && currentTotal > 0) {
      setLiters(String(roundTo(currentTotal / nextPrice, 3)));
    }
  };

  const handleSave = () => {
    if (!date) {
      toast.error(t('car_dateRequired'));
      return;
    }
    if (odometer === '' || !Number.isFinite(Number(odometer)) || Number(odometer) < 0) {
      toast.error(t('car_odometerRequired'));
      return;
    }
    if (!Number.isFinite(Number(liters)) || Number(liters) <= 0) {
      toast.error(t('car_litersRequired'));
      return;
    }
    if (addToExpenses) {
      if (Number(totalCost) <= 0 && Number(pricePerLiter) <= 0) {
        toast.error(t('car_priceRequired'));
        return;
      }
      if (!accountId) {
        toast.error(t('car_accountRequired'));
        return;
      }
    }
    if (!vehicle?._id) {
      toast.error(t('car_noVehicle'));
      return;
    }

    const payload = {
      vehicleId: data?._id ? data.vehicleId : vehicle._id,
      date,
      time,
      fuelType,
      odometer: Number(odometer),
      liters: Number(liters),
      totalCost: Number(totalCost) || 0,
      pricePerLiter: Number(pricePerLiter) || 0,
      fullTank,
      missedPrevious,
      station: station.trim(),
      notes: notes.trim(),
      addToExpenses,
      accountId: addToExpenses ? accountId : null,
      categoryId: addToExpenses ? (categoryId || null) : null,
    };

    if (data?._id) {
      dispatch(updateRefuelRequest({ refuelId: data._id, refuelData: payload }));
      toast.success(t('car_refuelUpdated'));
    } else {
      dispatch(createRefuelRequest(payload));
      toast.success(addToExpenses ? t('car_refuelAddedWithExpense') : t('car_refuelSaved'));
    }
    toggle();
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="lg">
      <ModalHeader toggle={toggle}>
        {data?._id ? t('car_editRefuel') : t('car_addRefuel')}
      </ModalHeader>
      <ModalBody>
        {vehicle && (
          <div className="small text-muted mb-3">
            {t('car_vehicleLabel', { name: vehicle.name })}
          </div>
        )}

        <FormGroup>
          <Label>{t('car_odometer')} *</Label>
          <Input
            type="number"
            min="0"
            step="1"
            value={odometer}
            onChange={(e) => setOdometer(e.target.value)}
            placeholder="92508"
          />
          {defaultOdometer !== '' && (
            <small className="text-muted">
              {t('car_lastOdometerHint', { value: defaultOdometer })}
            </small>
          )}
        </FormGroup>

        <div className="row">
          <FormGroup className="col-6">
            <Label>{t('car_liters')} *</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={liters}
              onChange={(e) => handleLitersChange(e.target.value)}
              placeholder="33.57"
            />
          </FormGroup>
          <FormGroup className="col-6">
            <Label>{t('car_fuelTypeLabel')}</Label>
            <Input type="select" value={fuelType} onChange={(e) => setFuelType(e.target.value)}>
              {fuelTypeOptions.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </Input>
          </FormGroup>
        </div>

        <div className="row">
          <FormGroup className="col-6">
            <Label>{t('car_pricePerLiter')}</Label>
            <Input
              type="number"
              min="0"
              step="0.001"
              value={pricePerLiter}
              onChange={(e) => handlePricePerLiterChange(e.target.value)}
              placeholder="1.961"
            />
          </FormGroup>
          <FormGroup className="col-6">
            <Label>{t('car_totalCost')}</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={totalCost}
              onChange={(e) => handleTotalCostChange(e.target.value)}
              placeholder="65.83"
            />
          </FormGroup>
        </div>
        {computedPricePerLiter !== null && (
          <div className="small text-muted mb-3">
            {t('car_computedPricePerLiter', { price: formatMoney(computedPricePerLiter, currency) })}
          </div>
        )}

        <div className="row">
          <FormGroup className="col-6">
            <Label>{t('car_date')} *</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </FormGroup>
          <FormGroup className="col-6">
            <Label>{t('car_time')}</Label>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </FormGroup>
        </div>

        <FormGroup switch className="mb-2">
          <Input type="switch" checked={fullTank} onChange={(e) => setFullTank(e.target.checked)} />
          <Label check>{t('car_fullTank')}</Label>
        </FormGroup>

        <FormGroup>
          <Label>{t('car_station')}</Label>
          <Input value={station} onChange={(e) => setStation(e.target.value)} placeholder="Auchan - Vélizy-Villacoublay" />
        </FormGroup>

        <FormGroup>
          <Label>{t('car_notes')}</Label>
          <Input type="textarea" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormGroup>

        <FormGroup switch className="mb-3">
          <Input
            type="switch"
            checked={missedPrevious}
            onChange={(e) => setMissedPrevious(e.target.checked)}
          />
          <Label check>{t('car_missedPrevious')}</Label>
        </FormGroup>

        <div className="p-3 rounded border mb-2">
          <FormGroup switch className="mb-2">
            <Input
              type="switch"
              checked={addToExpenses}
              onChange={(e) => setAddToExpenses(e.target.checked)}
            />
            <Label check>{t('car_addToExpenses')}</Label>
          </FormGroup>
          <small className="text-muted d-block mb-3">{t('car_expenseHelp')}</small>
          {addToExpenses && (
            <div className="row">
              <FormGroup className="col-12 col-md-6">
                <Label>{t('car_expenseAccount')} *</Label>
                <Input type="select" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                  <option value="">{t('selectAccount')}</option>
                  {activeAccounts.map((account) => (
                    <option key={account._id} value={account._id}>{account.name}</option>
                  ))}
                </Input>
              </FormGroup>
              <FormGroup className="col-12 col-md-6">
                <Label>{t('car_expenseCategory')}</Label>
                <Input type="select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">{t('noneCategory')}</option>
                  {expenseCategories.map((category) => (
                    <option key={category._id} value={category._id}>{category.name}</option>
                  ))}
                </Input>
              </FormGroup>
            </div>
          )}
        </div>
      </ModalBody>
      <ModalFooter className="d-flex justify-content-between">
        <div>
          {data?._id && (
            <DeleteDropDown
              direction="up"
              deleteFunction={deleteRefuelRequest}
              data={data._id}
              isOpen={isDeleteOpen}
              toggle={() => setIsDeleteOpen((prev) => !prev)}
              afterDelete={() => {
                toast.success(t('car_refuelDeleted'));
                toggle();
              }}
            />
          )}
        </div>
        <div className="d-flex gap-2">
          <Button color="secondary" onClick={toggle}>{t('cancel')}</Button>
          <Button color="primary" disabled={saving} onClick={handleSave}>{t('save')}</Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}
