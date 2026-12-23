import { useEffect, useState } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
  createVehicleRequest,
  updateVehicleRequest,
  deleteVehicleRequest,
} from '../../redux/vehicles/vehiclesReducer';
import DeleteDropDown from '../ui/deleteDropDown';

export default function VehicleModal({ isOpen, toggle, data }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { saving } = useSelector((state) => state.vehicles);

  const [name, setName] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [plate, setPlate] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [tankCapacity, setTankCapacity] = useState('');
  const [notes, setNotes] = useState('');
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIsDeleteOpen(false);
    if (data?._id) {
      setName(data.name || '');
      setMake(data.make || '');
      setModel(data.model || '');
      setYear(data.year ?? '');
      setPlate(data.plate || '');
      setFuelType(data.fuelType || '');
      setTankCapacity(data.tankCapacity ?? '');
      setNotes(data.notes || '');
    } else {
      setName('');
      setMake('');
      setModel('');
      setYear('');
      setPlate('');
      setFuelType('');
      setTankCapacity('');
      setNotes('');
    }
  }, [isOpen, data]);

  const handleSave = () => {
    if (!name.trim()) {
      toast.error(t('car_vehicleNameRequired'));
      return;
    }
    const payload = {
      name: name.trim(),
      make: make.trim(),
      model: model.trim(),
      year: year ? Number(year) : null,
      plate: plate.trim(),
      fuelType: fuelType.trim(),
      tankCapacity: Number(tankCapacity) || 0,
      notes: notes.trim(),
    };
    if (data?._id) {
      dispatch(updateVehicleRequest({ vehicleId: data._id, vehicleData: payload }));
    } else {
      dispatch(createVehicleRequest(payload));
    }
    toast.success(t('car_vehicleSaved'));
    toggle();
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="lg">
      <ModalHeader toggle={toggle}>
        {data?._id ? t('car_editVehicle') : t('car_addVehicle')}
      </ModalHeader>
      <ModalBody>
        <div className="row">
          <FormGroup className="col-12 col-md-6">
            <Label>{t('car_vehicleName')} *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Brand Model" />
          </FormGroup>
          <FormGroup className="col-6 col-md-3">
            <Label>{t('car_year')}</Label>
            <Input type="number" min="1900" max="2100" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2019" />
          </FormGroup>
          <FormGroup className="col-6 col-md-3">
            <Label>{t('car_tankCapacity')}</Label>
            <Input type="number" step="0.1" min="0" value={tankCapacity} onChange={(e) => setTankCapacity(e.target.value)} placeholder="40" />
          </FormGroup>
        </div>
        <div className="row">
          <FormGroup className="col-12 col-md-4">
            <Label>{t('car_make')}</Label>
            <Input value={make} onChange={(e) => setMake(e.target.value)} placeholder="Brand" />
          </FormGroup>
          <FormGroup className="col-12 col-md-4">
            <Label>{t('car_model')}</Label>
            <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Model" />
          </FormGroup>
          <FormGroup className="col-12 col-md-4">
            <Label>{t('car_fuelType')}</Label>
            <Input value={fuelType} onChange={(e) => setFuelType(e.target.value)} placeholder="Essence" />
          </FormGroup>
        </div>
        <FormGroup>
          <Label>{t('car_plate')}</Label>
          <Input value={plate} onChange={(e) => setPlate(e.target.value)} />
        </FormGroup>
        <FormGroup>
          <Label>{t('car_notes')}</Label>
          <Input type="textarea" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormGroup>
      </ModalBody>
      <ModalFooter className="d-flex justify-content-between">
        <div>
          {data?._id && (
            <DeleteDropDown
              direction="up"
              deleteFunction={deleteVehicleRequest}
              data={data._id}
              isOpen={isDeleteOpen}
              toggle={() => setIsDeleteOpen((prev) => !prev)}
              afterDelete={() => {
                toast.success(t('car_vehicleDeleted'));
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
