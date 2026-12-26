import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import moment from 'moment';
import {
  Container, Row, Col, Card, CardBody, Button,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faCar, faGasPump, faPenToSquare, faChartLine, faCoins, faLocationDot,
} from '@fortawesome/free-solid-svg-icons';

import TableList from '../../components/ui/tables/TableList';
import FloatingActionMenu from '../../components/ui/FloatingActionMenu';
import ConfirmDeleteButton from '../../components/ui/ConfirmDeleteButton';
import LoadingBlock from '../../components/ui/LoadingBlock';
import VehicleModal from '../../components/Modals/VehicleModal';
import RefuelModal from '../../components/Modals/RefuelModal';
import { getProfileRequest } from '../../redux/profile/profileReducer';
import { getAllAccountsRequest } from '../../redux/accounts/accountsReducer';
import { getAllCategoriesRequest } from '../../redux/categories/categoriesReducer';
import { getAllVehiclesRequest, deleteRefuelRequest } from '../../redux/vehicles/vehiclesReducer';
import { formatMoney, formatNumber } from '../../helpers/finance';

export default function CarPage() {
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();

  const { vehicles, refuels } = useSelector((state) => state.vehicles.value);
  const { loading } = useSelector((state) => state.vehicles);
  const { profile } = useSelector((state) => state.profile.value);
  const currency = profile?.currency || 'EUR';

  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [refuelModalOpen, setRefuelModalOpen] = useState(false);
  const [editingRefuel, setEditingRefuel] = useState(null);
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const previousVehicleCount = useRef(vehicles.length);

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllAccountsRequest());
    dispatch(getAllCategoriesRequest());
    dispatch(getAllVehiclesRequest());
  }, [dispatch]);

  useEffect(() => {
    if (vehicles.length === 0) {
      if (selectedVehicleId) setSelectedVehicleId('');
      return;
    }
    if (!vehicles.some((vehicle) => vehicle._id === selectedVehicleId)) {
      setSelectedVehicleId(vehicles[0]._id);
    }
  }, [vehicles, selectedVehicleId]);

  // Automatically select a newly added vehicle.
  useEffect(() => {
    if (vehicles.length > previousVehicleCount.current) {
      const newest = vehicles[vehicles.length - 1];
      if (newest?._id) setSelectedVehicleId(newest._id);
    }
    previousVehicleCount.current = vehicles.length;
  }, [vehicles]);

  const vehicle = vehicles.find((item) => item._id === selectedVehicleId) || vehicles[0] || null;

  const chronological = useMemo(() => {
    const list = refuels.filter((refuel) => !vehicle || refuel.vehicleId === vehicle._id);
    const sorted = [...list].sort((a, b) => (
      String(a.date || '').localeCompare(String(b.date || ''))
      || Number(a.odometer || 0) - Number(b.odometer || 0)
    ));
    return sorted.map((refuel, index) => {
      const prev = index > 0 ? sorted[index - 1] : null;
      const distance = prev ? Math.max(0, Number(refuel.odometer || 0) - Number(prev.odometer || 0)) : null;
      let consumption = null;
      if (!refuel.missedPrevious) {
        consumption = refuel.consumption !== null && refuel.consumption !== undefined && refuel.consumption !== ''
          ? Number(refuel.consumption)
          : null;
        if ((consumption === null || Number.isNaN(consumption)) && prev && distance > 0) {
          consumption = (Number(refuel.liters || 0) / distance) * 100;
        }
      }
      const costPerKm = distance > 0 && Number(refuel.totalCost) > 0
        ? Number(refuel.totalCost) / distance
        : null;
      return {
        ...refuel, _distance: distance, _consumption: consumption, _costPerKm: costPerKm,
      };
    });
  }, [refuels, vehicle]);

  const latest = chronological.length > 0 ? chronological[chronological.length - 1] : null;
  const first = chronological.length > 0 ? chronological[0] : null;
  const totalLiters = chronological.reduce((sum, refuel) => sum + (Number(refuel.liters) || 0), 0);
  const totalCost = chronological.reduce((sum, refuel) => sum + (Number(refuel.totalCost) || 0), 0);
  const totalDistance = chronological.length > 1
    ? Math.max(0, Number(latest.odometer || 0) - Number(first.odometer || 0))
    : 0;
  const fuelAfterFirst = chronological.slice(1).reduce((sum, refuel) => sum + (Number(refuel.liters) || 0), 0);
  const avgConsumption = totalDistance > 0 ? (fuelAfterFirst / totalDistance) * 100 : null;
  const avgPricePerLiter = totalLiters > 0 ? totalCost / totalLiters : 0;
  const lastOdometer = latest ? Number(latest.odometer) || 0 : null;

  const tableRows = useMemo(() => [...chronological].reverse(), [chronological]);

  const formatDate = (date) => {
    if (!date) return '—';
    return moment(date).locale((i18n.language || 'fr').startsWith('en') ? 'en' : 'fr').format('DD MMM YYYY');
  };

  const openNewRefuel = () => {
    setEditingRefuel(null);
    setRefuelModalOpen(true);
  };

  const openEditRefuel = (refuel) => {
    setEditingRefuel(refuel);
    setRefuelModalOpen(true);
  };

  const openNewVehicleModal = () => {
    setEditingVehicle(null);
    setVehicleModalOpen(true);
  };

  const openEditVehicleModal = () => {
    setEditingVehicle(vehicle);
    setVehicleModalOpen(true);
  };

  const columns = [
    {
      label: t('car_colDate'),
      field: 'date',
      render: (refuel) => (
        <div>
          <span className="fw-semibold">{moment(refuel.date).format('DD/MM/YYYY')}</span>
          {refuel.time ? <small className="text-muted d-block">{refuel.time}</small> : null}
        </div>
      ),
    },
    {
      label: t('car_colOdometer'),
      field: 'odometer',
      render: (refuel) => `${formatNumber(refuel.odometer, 0)} km`,
    },
    {
      label: t('car_colDistance'),
      field: 'distance',
      render: (refuel) => (refuel._distance !== null ? `${formatNumber(refuel._distance, 0)} km` : '—'),
    },
    {
      label: t('car_colLiters'),
      field: 'liters',
      render: (refuel) => `${formatNumber(refuel.liters, 2)} L`,
    },
    {
      label: t('car_colFuelType'),
      field: 'fuelType',
      render: (refuel) => refuel.fuelType || '—',
    },
    {
      label: t('car_colTotal'),
      field: 'totalCost',
      render: (refuel) => (Number(refuel.totalCost) > 0 ? formatMoney(refuel.totalCost, currency) : '—'),
    },
    {
      label: t('car_colPricePerLiter'),
      field: 'pricePerLiter',
      render: (refuel) => (Number(refuel.pricePerLiter) > 0 ? `${formatNumber(refuel.pricePerLiter, 3)} €/L` : '—'),
    },
    {
      label: t('car_colConsumption'),
      field: 'consumption',
      render: (refuel) => (
        refuel._consumption !== null && Number.isFinite(Number(refuel._consumption))
          ? <span className="fw-semibold text-primary">{formatNumber(refuel._consumption, 2)} L/100</span>
          : '—'
      ),
    },
    {
      label: t('car_colCostPerKm'),
      field: 'costPerKm',
      render: (refuel) => (
        refuel._costPerKm !== null && Number.isFinite(Number(refuel._costPerKm))
          ? `${formatNumber(refuel._costPerKm, 3)} €/km`
          : '—'
      ),
    },
    {
      label: t('car_colFull'),
      field: 'fullTank',
      render: (refuel) => (refuel.fullTank !== false ? <span className="badge bg-success">{t('car_yes')}</span> : '—'),
    },
    {
      label: t('car_colStation'),
      field: 'station',
      render: (refuel) => (
        refuel.station
          ? <span className="d-inline-block text-truncate align-middle" style={{ maxWidth: 180 }} title={refuel.station}>{refuel.station}</span>
          : '—'
      ),
    },
    {
      label: t('car_colExpense'),
      field: 'expense',
      render: (refuel) => (
        refuel.transactionId
          ? <span className="badge bg-success">{t('car_expenseLinked')}</span>
          : <span className="text-muted">—</span>
      ),
    },
    {
      label: t('actions'),
      field: 'actions',
      render: (refuel) => (
        <div className="d-inline-flex align-items-center gap-1">
          <Button
            size="sm"
            color="light"
            onClick={(e) => { e.stopPropagation(); openEditRefuel(refuel); }}
            title={t('edit')}
            aria-label={t('edit')}
          >
            <FontAwesomeIcon icon={faPenToSquare} />
          </Button>
          <ConfirmDeleteButton
            deleteFunction={deleteRefuelRequest}
            data={refuel._id}
            afterDelete={() => toast.success(t('car_refuelDeleted'))}
          />
        </div>
      ),
    },
  ];

  const vehicleDetails = vehicle
    ? [
      vehicle.name,
      vehicle.year,
      vehicle.fuelType,
      vehicle.tankCapacity ? `${vehicle.tankCapacity} L` : null,
    ].filter(Boolean).join(' · ')
    : t('car_subtitle');

  return (
    <Container fluid className="dashboard-page has-fab px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-3">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-1">
                  <FontAwesomeIcon icon={faCar} className="me-2" />
                  {t('car_title')}
                </h1>
                <p className="text-muted mb-0">{vehicleDetails}</p>
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2">
                {vehicles.length > 0 && (
                  <div className="d-flex align-items-center gap-2">
                    <select
                      className="form-select"
                      style={{ minWidth: 170 }}
                      value={vehicle?._id || ''}
                      onChange={(e) => setSelectedVehicleId(e.target.value)}
                      aria-label={t('car_selectVehicle')}
                    >
                      {vehicles.map((item) => (
                        <option key={item._id} value={item._id}>{item.name}</option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      color="light"
                      onClick={openEditVehicleModal}
                      title={t('car_editVehicle')}
                      aria-label={t('car_editVehicle')}
                    >
                      <FontAwesomeIcon icon={faPenToSquare} />
                    </Button>
                  </div>
                )}
                <div className="header-actions d-none d-md-flex flex-wrap gap-2">
                  <Button color="secondary" outline onClick={openNewVehicleModal}>
                    <FontAwesomeIcon icon={faPlus} className="me-2" />
                    {t('car_addVehicle')}
                  </Button>
                  <Button color="primary" className="btn-custom" onClick={openNewRefuel} disabled={!vehicle}>
                    <FontAwesomeIcon icon={faPlus} className="me-2" />
                    {t('car_addRefuel')}
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {loading && !vehicle && (
        <Row className="g-3">
          <Col xs={12}>
            <Card className="dashboard-card border-0 shadow-sm">
              <CardBody>
                <LoadingBlock minHeight={200} />
              </CardBody>
            </Card>
          </Col>
        </Row>
      )}

      {!vehicle && !loading && (
        <Row className="g-3">
          <Col xs={12}>
            <Card className="border-0 shadow-sm">
              <CardBody className="p-4 text-center">
                <FontAwesomeIcon icon={faCar} size="2x" className="text-primary mb-3" />
                <p className="text-muted mb-3">{t('car_noVehicle')}</p>
                <Button color="primary" onClick={openNewVehicleModal}>
                  <FontAwesomeIcon icon={faPlus} className="me-2" />
                  {t('car_addVehicle')}
                </Button>
              </CardBody>
            </Card>
          </Col>
        </Row>
      )}

      {vehicle && (
        <>
          <Row className="g-3 mb-4">
            <Col lg={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3 d-flex justify-content-between align-items-center">
                  <div>
                    <div className="small text-muted">{t('car_statOdometer')}</div>
                    <div className="h5 fw-bold mb-0 text-primary">
                      {lastOdometer !== null ? `${formatNumber(lastOdometer, 0)} km` : '—'}
                    </div>
                    <small className="text-muted">
                      {latest ? t('car_lastRefuelOn', { date: formatDate(latest.date) }) : '—'}
                    </small>
                  </div>
                  <FontAwesomeIcon icon={faCar} size="2x" className="text-primary opacity-75" />
                </CardBody>
              </Card>
            </Col>
            <Col lg={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3 d-flex justify-content-between align-items-center">
                  <div>
                    <div className="small text-muted">{t('car_statConsumption')}</div>
                    <div className="h5 fw-bold mb-0 text-success">
                      {avgConsumption !== null ? `${formatNumber(avgConsumption, 2)} L/100` : '—'}
                    </div>
                    <small className="text-muted">
                      {latest && latest._consumption !== null && Number.isFinite(Number(latest._consumption))
                        ? t('car_lastConsumption', { value: formatNumber(latest._consumption, 2) })
                        : t('car_refuelCount', { count: chronological.length })}
                    </small>
                  </div>
                  <FontAwesomeIcon icon={faGasPump} size="2x" className="text-success opacity-75" />
                </CardBody>
              </Card>
            </Col>
            <Col lg={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3 d-flex justify-content-between align-items-center">
                  <div>
                    <div className="small text-muted">{t('car_statDistance')}</div>
                    <div className="h5 fw-bold mb-0">{formatNumber(totalDistance, 0)} km</div>
                    <small className="text-muted">
                      {first ? t('car_since', { date: formatDate(first.date) }) : '—'}
                    </small>
                  </div>
                  <FontAwesomeIcon icon={faChartLine} size="2x" className="text-info opacity-75" />
                </CardBody>
              </Card>
            </Col>
            <Col lg={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3 d-flex justify-content-between align-items-center">
                  <div>
                    <div className="small text-muted">{t('car_statFuel')}</div>
                    <div className="h5 fw-bold mb-0">{formatNumber(totalLiters, 1)} L</div>
                    <small className="text-muted">
                      {formatMoney(totalCost, currency)}
                      {avgPricePerLiter > 0 ? ` · ${formatNumber(avgPricePerLiter, 3)} €/L` : ''}
                    </small>
                  </div>
                  <FontAwesomeIcon icon={faCoins} size="2x" className="text-warning opacity-75" />
                </CardBody>
              </Card>
            </Col>
          </Row>

          {latest && (
            <Row className="g-3 mb-4">
              <Col xs={12}>
                <Card className="dashboard-card border-0 shadow-sm">
                  <CardBody className="p-3">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                      <h5 className="fw-bold mb-0">
                        <FontAwesomeIcon icon={faGasPump} className="me-2 text-primary" />
                        {t('car_lastRefuelTitle')}
                      </h5>
                      <span className="badge bg-light text-muted fw-semibold">
                        {formatDate(latest.date)}
                        {latest.time ? ` · ${latest.time}` : ''}
                      </span>
                    </div>
                    <Row className="g-2">
                      <Col lg={3} md={6} xs={6}>
                        <div className="p-3 rounded bg-light h-100">
                          <div className="small text-muted">
                            <FontAwesomeIcon icon={faLocationDot} className="me-2 text-primary" />
                            {t('car_colStation')}
                          </div>
                          <div className="fw-bold mt-1 text-truncate" title={latest.station || ''}>
                            {latest.station || '—'}
                          </div>
                          <small className="text-muted d-block text-truncate">
                            {latest.fuelType || '—'} · {latest.fullTank !== false ? t('car_fullTank') : t('car_partialTank')}
                          </small>
                        </div>
                      </Col>
                      <Col lg={3} md={6} xs={6}>
                        <div className="p-3 rounded bg-light h-100">
                          <div className="small text-muted">
                            <FontAwesomeIcon icon={faGasPump} className="me-2 text-success" />
                            {t('car_lastRefuelLitersTitle')}
                          </div>
                          <div className="h5 fw-bold mb-0 mt-1">{formatNumber(latest.liters, 2)} L</div>
                          <small className="text-muted d-block text-truncate">
                            {formatNumber(latest.odometer, 0)} km
                            {latest._distance !== null ? ` · +${formatNumber(latest._distance, 0)} km` : ''}
                          </small>
                        </div>
                      </Col>
                      <Col lg={3} md={6} xs={6}>
                        <div className="p-3 rounded bg-light h-100">
                          <div className="small text-muted">
                            <FontAwesomeIcon icon={faCoins} className="me-2 text-warning" />
                            {t('car_lastRefuelCostTitle')}
                          </div>
                          <div className="h5 fw-bold mb-0 mt-1 text-warning">
                            {Number(latest.totalCost) > 0 ? formatMoney(latest.totalCost, currency) : '—'}
                          </div>
                          <small className="text-muted d-block text-truncate">
                            {Number(latest.pricePerLiter) > 0 ? `${formatNumber(latest.pricePerLiter, 3)} €/L` : '—'}
                            {latest._costPerKm !== null ? ` · ${formatNumber(latest._costPerKm, 3)} €/km` : ''}
                          </small>
                        </div>
                      </Col>
                      <Col lg={3} md={6} xs={6}>
                        <div className="p-3 rounded bg-light h-100">
                          <div className="small text-muted">
                            <FontAwesomeIcon icon={faChartLine} className="me-2 text-info" />
                            {t('car_lastRefuelConsumptionTitle')}
                          </div>
                          <div className="h5 fw-bold mb-0 mt-1 text-primary">
                            {latest._consumption !== null && Number.isFinite(Number(latest._consumption))
                              ? `${formatNumber(latest._consumption, 2)} L/100`
                              : '—'}
                          </div>
                          <small className="text-muted d-block text-truncate">
                            {latest.transactionId ? t('car_expenseLinked') : '—'}
                          </small>
                        </div>
                      </Col>
                    </Row>
                  </CardBody>
                </Card>
              </Col>
            </Row>
          )}

          <Row className="g-3">
            <Col xs={12}>
              <Card className="recurring-table-card border-0 shadow-sm">
                <CardBody className="p-0">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2">
                    <div>
                      <h5 className="fw-bold mb-1 text-primary">
                        <FontAwesomeIcon icon={faGasPump} className="me-2" />
                        {t('car_refuelsTitle')}
                      </h5>
                      <small className="text-muted">{t('car_refuelCount', { count: chronological.length })}</small>
                    </div>
                    <Button size="sm" color="primary" outline onClick={openNewRefuel}>
                      <FontAwesomeIcon icon={faPlus} className="me-1" /> {t('car_addRefuel')}
                    </Button>
                  </div>
                  <TableList
                    data={tableRows}
                    columns={columns}
                    onRowClick={openEditRefuel}
                    emptyText={loading ? t('loading') : t('car_refuelsEmpty')}
                  />
                </CardBody>
              </Card>
            </Col>
          </Row>
        </>
      )}

      <FloatingActionMenu
        items={[
          ...(vehicle ? [{ key: 'refuel', label: t('car_addRefuel'), icon: faPlus, onClick: openNewRefuel }] : []),
          { key: 'vehicle-new', label: t('car_addVehicle'), icon: faCar, onClick: openNewVehicleModal },
          ...(vehicle ? [{ key: 'vehicle-edit', label: t('car_editVehicle'), icon: faPenToSquare, onClick: openEditVehicleModal }] : []),
        ]}
      />

      <VehicleModal
        isOpen={vehicleModalOpen}
        toggle={() => setVehicleModalOpen(false)}
        data={editingVehicle}
      />
      <RefuelModal
        isOpen={refuelModalOpen}
        toggle={() => setRefuelModalOpen(false)}
        data={editingRefuel}
        vehicle={vehicle}
        defaultOdometer={lastOdometer !== null ? String(lastOdometer) : ''}
      />
    </Container>
  );
}
