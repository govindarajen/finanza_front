import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  Container, Row, Col, Card, CardBody, Spinner,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChartLine, faCalendarDays, faChevronLeft, faChevronRight,
} from '@fortawesome/free-solid-svg-icons';
import { Chart as ChartJS, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { Bar } from 'react-chartjs-2';

import { getAllTotaleObbRequest } from '../../redux/totaleObb/totaleObbReducer';
import { getProfileRequest } from '../../redux/profile/profileReducer';
import { useThemeMode, getChartTheme } from '../../helpers/theme';
import { formatMoney } from '../../helpers/finance';

ChartJS.register(Tooltip, Legend, ChartDataLabels, CategoryScale, LinearScale, BarElement);

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const normalized = value.replace(',', '.').replace(/\s/g, '');
    if (normalized !== '' && !Number.isNaN(Number(normalized))) return Number(normalized);
  }
  return null;
}

export default function ObjectivesPage() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const themeMode = useThemeMode();
  const chartTheme = getChartTheme(themeMode);

  const { entries } = useSelector((state) => state.totaleObb.value);
  const { loading } = useSelector((state) => state.totaleObb);
  const { profile } = useSelector((state) => state.profile.value);
  const currency = profile?.currency || 'EUR';

  const [selectedYear, setSelectedYear] = useState(null);

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllTotaleObbRequest());
  }, [dispatch]);

  const years = useMemo(
    () => [...new Set(entries.map((entry) => Number(entry.year)))]
      .filter((year) => Number.isFinite(year))
      .sort((a, b) => b - a),
    [entries]
  );

  useEffect(() => {
    if (years.length === 0) return;
    setSelectedYear((prev) => {
      if (prev && years.includes(Number(prev))) return prev;
      const currentYear = new Date().getFullYear();
      return String(years.includes(currentYear) ? currentYear : years[0]);
    });
  }, [years]);

  const rows = useMemo(() => {
    if (!selectedYear) return [];
    return entries
      .filter((entry) => Number(entry.year) === Number(selectedYear))
      .sort((a, b) => {
        const am = a.monthNumber == null ? 99 : Number(a.monthNumber);
        const bm = b.monthNumber == null ? 99 : Number(b.monthNumber);
        if (am !== bm) return am - bm;
        return new Date(a.createdAt) - new Date(b.createdAt);
      });
  }, [entries, selectedYear]);

  const yearIndex = years.findIndex((year) => String(year) === String(selectedYear));
  const goYear = (delta) => {
    const nextIndex = yearIndex + delta;
    if (nextIndex >= 0 && nextIndex < years.length) {
      setSelectedYear(String(years[nextIndex]));
    }
  };

  const summary = useMemo(() => {
    const objectives = [];
    const actual10 = [];
    const gaps = [];
    rows.forEach((row) => {
      const obj = toNumber(row.objective);
      const act = toNumber(row.actual10);
      if (obj !== null) objectives.push(obj);
      if (act !== null) actual10.push(act);
      if (obj !== null && act !== null) gaps.push(act - obj);
    });
    const avg = (list) => (list.length ? list.reduce((sum, v) => sum + v, 0) / list.length : null);
    return {
      avgObjective: avg(objectives),
      avgActual10: avg(actual10),
      avgGap: avg(gaps),
      trackedMonths: rows.filter((row) => (
        ['objective', 'actual7', 'actual10', 'fe', 'la', 'cash'].some((key) => toNumber(row[key]) !== null)
        || row.note1 || row.note2 || row.note
      )).length,
    };
  }, [rows]);

  const displayValue = (value) => {
    if (value === null || value === undefined || value === '') return '—';
    const number = toNumber(value);
    return number !== null ? formatMoney(number, currency) : String(value);
  };

  const notesOf = (row) => [row.note1, row.note2, row.note].filter(Boolean).join(' · ');

  const chartRows = rows.filter((row) => toNumber(row.objective) !== null || toNumber(row.actual10) !== null);

  const chartData = {
    labels: chartRows.map((row) => row.month || '—'),
    datasets: [
      {
        label: t('objectives_objective'),
        data: chartRows.map((row) => toNumber(row.objective)),
        backgroundColor: chartTheme.leftover,
        borderRadius: 6,
      },
      {
        label: t('objectives_actual10'),
        data: chartRows.map((row) => toNumber(row.actual10)),
        backgroundColor: chartTheme.income,
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: chartTheme.legend, usePointStyle: true, boxWidth: 8, padding: 16 },
      },
      datalabels: { display: false },
    },
    scales: {
      x: {
        ticks: { color: chartTheme.ticks },
        grid: { color: chartTheme.grid },
      },
      y: {
        beginAtZero: true,
        ticks: { color: chartTheme.ticks },
        grid: { color: chartTheme.grid },
      },
    },
  };

  const yearLabel = (year) => `${year}`;

  return (
    <Container fluid className="dashboard-page px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-3">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-1">
                  <FontAwesomeIcon icon={faChartLine} className="me-2" />
                  {t('objectives_title')}
                </h1>
                <p className="text-muted mb-0">{t('objectives_subtitle')}</p>
              </div>
              {years.length > 0 && (
                <div className="d-flex align-items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() => goYear(1)}
                    disabled={yearIndex >= years.length - 1}
                    aria-label={t('previousYear')}
                  >
                    <FontAwesomeIcon icon={faChevronLeft} />
                  </button>
                  <select
                    className="form-select"
                    style={{ width: 120 }}
                    value={selectedYear || ''}
                    onChange={(e) => setSelectedYear(e.target.value)}
                  >
                    {years.map((year) => (
                      <option key={year} value={year}>{yearLabel(year)}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() => goYear(-1)}
                    disabled={yearIndex <= 0}
                    aria-label={t('nextYear')}
                  >
                    <FontAwesomeIcon icon={faChevronRight} />
                  </button>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      {loading && entries.length === 0 ? (
        <div className="d-flex justify-content-center py-5">
          <Spinner />
        </div>
      ) : entries.length === 0 ? (
        <Card className="dashboard-card border-0 shadow-sm">
          <CardBody className="p-5 text-center text-muted">
            {t('objectives_empty')}
          </CardBody>
        </Card>
      ) : (
        <>
          <Row className="g-3 mb-4">
            <Col xl={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <div className="small text-muted">{t('objectives_avgObjective')}</div>
                  <div className="h4 fw-bold mb-0 mt-2">
                    {summary.avgObjective !== null ? formatMoney(summary.avgObjective, currency) : '—'}
                  </div>
                </CardBody>
              </Card>
            </Col>
            <Col xl={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <div className="small text-muted">{t('objectives_avgActual10')}</div>
                  <div className="h4 fw-bold mb-0 mt-2 text-success">
                    {summary.avgActual10 !== null ? formatMoney(summary.avgActual10, currency) : '—'}
                  </div>
                </CardBody>
              </Card>
            </Col>
            <Col xl={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <div className="small text-muted">{t('objectives_avgGap')}</div>
                  <div className={`h4 fw-bold mb-0 mt-2 ${summary.avgGap !== null && summary.avgGap >= 0 ? 'text-success' : 'text-danger'}`}>
                    {summary.avgGap !== null
                      ? `${summary.avgGap >= 0 ? '+' : ''}${formatMoney(summary.avgGap, currency)}`
                      : '—'}
                  </div>
                </CardBody>
              </Card>
            </Col>
            <Col xl={3} md={6} xs={6}>
              <Card className="dashboard-card border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <div className="small text-muted">{t('objectives_monthsCount')}</div>
                  <div className="h4 fw-bold mb-0 mt-2 d-flex align-items-center gap-2">
                    <FontAwesomeIcon icon={faCalendarDays} className="text-primary" />
                    {summary.trackedMonths}
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>

          <Row className="g-3 mb-4">
            <Col xs={12}>
              <Card className="dashboard-card border-0 shadow-sm">
                <CardBody className="p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                    <h5 className="fw-bold mb-0">{t('objectives_chartTitle')} {selectedYear}</h5>
                    <small className="text-muted">{t('objectives_chartHint')}</small>
                  </div>
                  {chartRows.length > 0 ? (
                    <div style={{ height: 300 }}>
                      <Bar data={chartData} options={chartOptions} />
                    </div>
                  ) : (
                    <p className="text-muted mb-0 text-center py-4">{t('objectives_noChartData')}</p>
                  )}
                </CardBody>
              </Card>
            </Col>
          </Row>

          <Row className="g-3">
            <Col xs={12}>
              <Card className="dashboard-card border-0 shadow-sm">
                <CardBody className="p-4">
                  <h5 className="fw-bold mb-3">{t('objectives_tableTitle')} {selectedYear}</h5>
                  <div className="table-responsive">
                    <table className="table align-middle mb-0">
                      <thead>
                        <tr>
                          <th>{t('stats_colMonth')}</th>
                          <th className="text-end">{t('objectives_objective')}</th>
                          <th className="text-end">{t('objectives_actual7')}</th>
                          <th className="text-end">{t('objectives_actual10')}</th>
                          <th className="text-end">{t('objectives_fe')}</th>
                          <th className="text-end">{t('objectives_la')}</th>
                          <th className="text-end">{t('objectives_cash')}</th>
                          <th className="text-center">{t('objectives_status')}</th>
                          <th>{t('objectives_notes')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => {
                          const objective = toNumber(row.objective);
                          const actual10 = toNumber(row.actual10);
                          const hasBoth = objective !== null && actual10 !== null;
                          const reached = hasBoth && actual10 >= objective;
                          const notes = notesOf(row);
                          return (
                            <tr key={row._id}>
                              <td className="fw-semibold">{row.month || '—'}</td>
                              <td className="text-end">{displayValue(row.objective)}</td>
                              <td className="text-end">{displayValue(row.actual7)}</td>
                              <td className={`text-end fw-semibold ${hasBoth ? (reached ? 'text-success' : 'text-danger') : ''}`}>
                                {displayValue(row.actual10)}
                              </td>
                              <td className="text-end">{displayValue(row.fe)}</td>
                              <td className="text-end">{displayValue(row.la)}</td>
                              <td className="text-end">{displayValue(row.cash)}</td>
                              <td className="text-center">
                                {hasBoth ? (
                                  reached
                                    ? <span className="badge bg-success">{t('objectives_statusReached')}</span>
                                    : <span className="badge bg-danger">{t('objectives_statusMissed')}</span>
                                ) : (
                                  <span className="text-muted">—</span>
                                )}
                              </td>
                              <td style={{ minWidth: 200 }}>
                                {notes ? <small>{notes}</small> : <span className="text-muted">—</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </Container>
  );
}
