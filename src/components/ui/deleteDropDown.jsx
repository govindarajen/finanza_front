import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import {
  Dropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
  Button,
} from 'reactstrap';

export default function DeleteDropDown({
  direction, deleteFunction, data, toggle, isOpen, isIcon, secondBtn, afterDelete, label, buttonColor = 'secondary',
}) {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  return (
    <div className="d-flex">
      <Dropdown isOpen={isOpen} toggle={toggle} direction={direction} >
        <DropdownToggle tag="span" data-toggle="dropdown" aria-expanded={isOpen} className="dropDownBtn d-flex align-items-center justify-content-center">
            {isIcon ? <FontAwesomeIcon icon="fa-solid fa-trash-can" />
              :
              <Button type="button" color={buttonColor}>{label || t("delete")}</Button>
            }
        </DropdownToggle>
        <DropdownMenu className='w-auto'>
            <DropdownItem header>Confirmer</DropdownItem>
            <DropdownItem onClick={() => {
              dispatch(deleteFunction(data));
              if (typeof afterDelete === 'function') afterDelete();
            }}>{t("delete")}</DropdownItem>
            {
              secondBtn ? secondBtn : null
            }
            <DropdownItem divider />
            <DropdownItem onClick={toggle}>{t("cancel")}</DropdownItem>
        </DropdownMenu>
      </Dropdown>
    </div>
  );
}
