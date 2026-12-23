import { useState } from 'react';
import {
  Dropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { setLogout } from '../../../redux/users/userReducer.js';
import { persistor } from '../../../redux/store.js';
import { useNavigate } from 'react-router-dom';

function getInitials(name) {
  if (!name) return 'U';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ProfileDropDown() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { fullName } = useSelector((state) => state.account.value || {});

  const toggle = () => setDropdownOpen((prevState) => !prevState);

  const handleLogout = async () => {
    try {
      await persistor.purge();
      dispatch(setLogout());
      localStorage.removeItem('persist:root');
      sessionStorage.clear();
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  return (
    <Dropdown isOpen={dropdownOpen} toggle={toggle}>
      <DropdownToggle tag="button" className="userChip" aria-expanded={dropdownOpen}>
        <span className="userAvatar">{getInitials(fullName)}</span>
        <span className="userChipName">{fullName || 'User'}</span>
        <FontAwesomeIcon icon={faChevronDown} className="userChipCaret" />
      </DropdownToggle>
      <DropdownMenu end>
        <DropdownItem onClick={() => navigate('/settings')}>{t('settings')}</DropdownItem>
        <DropdownItem divider />
        <DropdownItem onClick={handleLogout}>{t('logout')}</DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
}
