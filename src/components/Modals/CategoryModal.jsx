import { useEffect, useState } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { dictionary } from '../../helpers/dictionary';
import { iconClasses } from '../../helpers/items';
import {
  createCategoryRequest,
  updateCategoryRequest,
  deleteCategoryRequest,
} from '../../redux/categories/categoriesReducer';
import DeleteDropDown from '../ui/deleteDropDown';

export default function CategoryModal({ isOpen, toggle, data }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { loading } = useSelector((state) => state.categories);

  const [name, setName] = useState('');
  const [kind, setKind] = useState('expense');
  const [icon, setIcon] = useState('fa-solid fa-tag');
  const [color, setColor] = useState('#95a5a6');
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIsDeleteOpen(false);
    if (data?._id) {
      setName(data.name || '');
      setKind(data.kind || 'expense');
      setIcon(data.icon || 'fa-solid fa-tag');
      setColor(data.color || '#95a5a6');
    } else {
      setName('');
      setKind('expense');
      setIcon('fa-solid fa-tag');
      setColor('#95a5a6');
    }
  }, [isOpen, data]);

  const handleSave = () => {
    if (!name.trim()) {
      toast.error(t('settings_category_nameRequired'));
      return;
    }
    const payload = { name: name.trim(), kind, icon, color };
    if (data?._id) {
      dispatch(updateCategoryRequest({ categoryId: data._id, categoryData: payload }));
    } else {
      dispatch(createCategoryRequest(payload));
    }
    toast.success(t('settings_category_saved'));
    toggle();
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle}>
      <ModalHeader toggle={toggle}>
        {data?._id ? t('settings_category_edit') : t('settings_category_new')}
      </ModalHeader>
      <ModalBody>
        <FormGroup>
          <Label>{t('settings_category_name')} *</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </FormGroup>
        <FormGroup>
          <Label>{t('settings_category_kind')}</Label>
          <Input type="select" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="expense">{t('settings_kind_expense')}</option>
            <option value="income">{t('settings_kind_income')}</option>
          </Input>
        </FormGroup>
        <FormGroup>
          <Label>{t('settings_category_icon')}</Label>
          <div className="d-flex align-items-center gap-2">
            <span className="d-inline-flex align-items-center justify-content-center border rounded" style={{ width: 40, height: 40, color }}>
              <FontAwesomeIcon icon={icon} />
            </span>
            <Input type="select" value={icon} onChange={(e) => setIcon(e.target.value)}>
              {Object.entries(iconClasses).map(([label, value]) => (
                <option key={label} value={value}>{label}</option>
              ))}
            </Input>
          </div>
        </FormGroup>
        <FormGroup>
          <Label>{t('settings_category_color')}</Label>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            {dictionary.categoryColors.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setColor(preset)}
                aria-label={preset}
                className="border-0 rounded-circle"
                style={{
                  width: 24,
                  height: 24,
                  backgroundColor: preset,
                  outline: color === preset ? '2px solid #0d6efd' : 'none',
                  outlineOffset: 2,
                }}
              />
            ))}
            <input type="color" className="form-control form-control-color" value={color} onChange={(e) => setColor(e.target.value)} />
          </div>
        </FormGroup>
      </ModalBody>
      <ModalFooter className="d-flex justify-content-between">
        <div>
          {data?._id && (
            <DeleteDropDown
              direction="up"
              deleteFunction={deleteCategoryRequest}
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
