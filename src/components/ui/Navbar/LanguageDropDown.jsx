import { useState } from 'react';
import {
  Dropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
} from 'reactstrap';
import frFlag from '../../../assets/flags/fr.png';
import enFlag from '../../../assets/flags/uk.png';
import { useTranslation } from 'react-i18next';
import i18n from '../../../locales/index.jsx';

export default function LanguageDropDown() {
  const { t } = useTranslation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [lang, setLang] = useState(() => localStorage.getItem('I18N_LANGUAGE') || i18n.language || 'fr_FR');

  const toggle = () => setDropdownOpen((prevState) => !prevState);

  const handleChangeLang = (nextLang) => {
    i18n.changeLanguage(nextLang);
    localStorage.setItem('I18N_LANGUAGE', nextLang);
    setLang(nextLang);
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
