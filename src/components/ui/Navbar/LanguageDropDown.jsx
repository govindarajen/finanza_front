import { useEffect, useState } from 'react';
import {
  Dropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import frFlag from '../../../assets/flags/fr.png';
import enFlag from '../../../assets/flags/uk.png';
import { useTranslation } from 'react-i18next';
import i18n from '../../../locales/index.jsx';
import { updateUserPreferencesRequest } from '../../../redux/users/userReducer';

export default function LanguageDropDown() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const prefLang = useSelector((state) => state.account.value?.pref?.lang);
  const isAuthenticated = useSelector((state) => !!state.account.value?.username);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [lang, setLang] = useState(() => (
    prefLang || localStorage.getItem('I18N_LANGUAGE') || i18n.language || 'fr_FR'
  ));

  const toggle = () => setDropdownOpen((prevState) => !prevState);

  useEffect(() => {
    if (!prefLang) return;
    const normalized = String(prefLang).toLowerCase().startsWith('en') ? 'en_EN' : 'fr_FR';
    if (i18n.language !== normalized) {
      i18n.changeLanguage(normalized);
    }
    localStorage.setItem('I18N_LANGUAGE', normalized);
    setLang(normalized);
  }, [prefLang]);

  const handleChangeLang = (nextLang) => {
    i18n.changeLanguage(nextLang);
    localStorage.setItem('I18N_LANGUAGE', nextLang);
    setLang(nextLang);
    if (isAuthenticated) {
      dispatch(updateUserPreferencesRequest({ pref: { lang: nextLang } }));
    }
  };

  return (
    <Dropdown isOpen={dropdownOpen} toggle={toggle}>
      <DropdownToggle tag="button" className="langSwitcher" aria-expanded={dropdownOpen}>
        {lang === 'fr_FR' ? (
          <img src={frFlag} alt="Français" />
        ) : (
          <img src={enFlag} alt="English" />
        )}
      </DropdownToggle>
      <DropdownMenu end className="langSwitcher-menu">
        <DropdownItem onClick={() => handleChangeLang('fr_FR')}>
          <img src={frFlag} alt="" />{t('french')}
        </DropdownItem>
        <DropdownItem divider />
        <DropdownItem onClick={() => handleChangeLang('en_EN')}>
          <img src={enFlag} alt="" />{t('english')}
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
}
