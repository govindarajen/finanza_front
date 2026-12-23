import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
  Container, Row, Col, Card, CardBody, Button, Input, FormGroup, Label, Spinner,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faPenToSquare, faShieldHalved, faGear, faTag,
} from '@fortawesome/free-solid-svg-icons';

import { dictionary } from '../../helpers/dictionary';
import { formatMoney } from '../../helpers/finance';
import {
  getProfileRequest, updateProfileRequest, clearProfileSaved,
} from '../../redux/profile/profileReducer';
import {
  getAllCategoriesRequest,
} from '../../redux/categories/categoriesReducer';
import CategoryModal from '../../components/Modals/CategoryModal';

export default function SettingPage() {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const { profile } = useSelector((state) => state.profile.value);
  const { saving, loading, lastSavedAt } = useSelector((state) => state.profile);
  const { categories } = useSelector((state) => state.categories.value);

  const [currency, setCurrency] = useState('EUR');
  const [monthlyObjective, setMonthlyObjective] = useState(0);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getAllCategoriesRequest());
  }, [dispatch]);

  useEffect(() => {
    setCurrency(profile?.currency || 'EUR');
    setMonthlyObjective(profile?.monthlyObjective ?? 0);
  }, [profile]);

  useEffect(() => {
    if (!lastSavedAt) return;
    toast.success(t('settings_saved'));
    dispatch(clearProfileSaved());
  }, [lastSavedAt, dispatch, t]);

  const handleSaveProfile = () => {
    dispatch(updateProfileRequest({
      currency,
      monthlyObjective: Number(monthlyObjective) || 0,
    }));
  };

  const openNewCategory = () => {
    setEditingCategory(null);
    setCategoryModalOpen(true);
  };

  const openEditCategory = (category) => {
    setEditingCategory(category);
    setCategoryModalOpen(true);
  };

  const renderCategoryList = (kind) => {
    const list = categories.filter((category) => category.kind === kind);
    if (list.length === 0) {
      return <p className="text-muted small mb-0">{t('settings_noCategories')}</p>;
    }
    return (
      <div className="d-flex flex-column gap-2">
        {list.map((category) => (
          <div key={category._id} className="d-flex justify-content-between align-items-center p-2 rounded bg-light">
            <span className="d-flex align-items-center gap-2">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle text-white"
                style={{ width: 32, height: 32, backgroundColor: category.color || '#95a5a6' }}
              >
                <FontAwesomeIcon icon={category.icon || faTag} />
              </span>
              <span className="fw-semibold">{category.name}</span>
            </span>
            <Button size="sm" color="light" onClick={() => openEditCategory(category)} title={t('edit')}>
              <FontAwesomeIcon icon={faPenToSquare} />
            </Button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <Container fluid className="dashboard-page px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="p-4">
              <h1 className="display-6 fw-bold text-primary mb-1">{t('settings_title')}</h1>
              <p className="text-muted mb-0">{t('settings_subtitle')}</p>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mb-4">
        <Col lg={5} xs={12}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-4">
              <h5 className="fw-bold mb-3">
                <FontAwesomeIcon icon={faGear} className="me-2 text-primary" />
                {t('settings_profile')}
              </h5>
              <FormGroup>
                <Label>{t('settings_currency')}</Label>
                <Input type="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {dictionary.currencies.map((item) => (
                    <option key={item.value} value={item.value}>{item.label}</option>
                  ))}
                </Input>
              </FormGroup>
              <FormGroup>
                <Label>{t('settings_monthlyObjective')}</Label>
                <Input
                  type="number"
                  min="0"
                  step="10"
                  value={monthlyObjective}
                  onChange={(e) => setMonthlyObjective(e.target.value)}
                />
                <small className="text-muted">{t('settings_monthlyObjectiveHelp')}</small>
              </FormGroup>
              {Number(monthlyObjective) > 0 && (
                <p className="small text-muted mb-3">
                  {t('settings_objectivePreview', { amount: formatMoney(monthlyObjective, currency) })}
                </p>
              )}
              <Button color="primary" disabled={saving} onClick={handleSaveProfile}>
                {saving ? <Spinner size="sm" /> : t('settings_save')}
              </Button>
            </CardBody>
          </Card>
        </Col>
        <Col lg={7} xs={12}>
          <Card className="dashboard-card border-0 shadow-sm h-100">
            <CardBody className="p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">
                  <FontAwesomeIcon icon={faTag} className="me-2 text-primary" />
                  {t('settings_categories')}
                </h5>
                <Button color="primary" size="sm" onClick={openNewCategory}>
                  <FontAwesomeIcon icon={faPlus} className="me-1" />
                  {t('settings_category_new')}
                </Button>
              </div>
              <p className="text-muted small">{t('settings_categoriesHelp')}</p>
              {loading ? (
                <div className="text-center py-3"><Spinner size="sm" /></div>
              ) : (
                <Row className="g-3">
                  <Col md={6} xs={12}>
                    <h6 className="fw-bold text-danger mb-2">{t('settings_kind_expense')}</h6>
                    {renderCategoryList('expense')}
                  </Col>
                  <Col md={6} xs={12}>
                    <h6 className="fw-bold text-success mb-2">{t('settings_kind_income')}</h6>
                    {renderCategoryList('income')}
                  </Col>
                </Row>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-4 d-flex gap-3 align-items-start">
              <FontAwesomeIcon icon={faShieldHalved} size="2x" className="text-success mt-1" />
              <div>
                <h6 className="fw-bold mb-1">{t('settings_securityTitle')}</h6>
                <p className="text-muted small mb-0">{t('settings_securityText')}</p>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <CategoryModal
        isOpen={categoryModalOpen}
        toggle={() => setCategoryModalOpen(false)}
        data={editingCategory}
      />
    </Container>
  );
}
