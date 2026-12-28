import { Fragment, useEffect, useState } from 'react';
import {
  Dropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
} from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import frFlag from '../../../assets/flags/fr.png';
import enFlag from '../../../assets/flags/uk.png';
import itFlag from '../../../assets/flags/it.png';
import { useTranslation } from 'react-i18next';
import i18n from '../../../locales/index.jsx';
import { updateUserPreferencesRequest } from '../../../redux/users/userReducer';

const LANGUAGES = [
  { code: 'fr_FR', flag: frFlag, labelKey: 'french', alt: 'Français' },
  { code: 'en_EN', flag: enFlag, labelKey: 'english', alt: 'English' },
  { code: 'it_IT', flag: itFlag, labelKey: 'italian', alt: 'Italiano' },
];

const normalizeLang = (value) => {
  const lang = String(value || '').toLowerCase();
  if (lang.startsWith('en')) return 'en_EN';
  if (lang.startsWith('it')) return 'it_IT';
  return 'fr_FR';
};

export default function LanguageDropDown() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const prefLang = useSelector((state) => state.account.value?.pref?.lang);
  const isAuthenticated = useSelector((state) => !!state.account.value?.username);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [lang, setLang] = useState(() => (
    normalizeLang(prefLang || localStorage.getItem('I18N_LANGUAGE') || i18n.language || 'fr_FR')
  ));

  const toggle = () => setDropdownOpen((prevState) => !prevState);

  useEffect(() => {
    if (!prefLang) return;
    const normalized = normalizeLang(prefLang);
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

  const currentLang = LANGUAGES.find((item) => item.code === lang) || LANGUAGES[0];

  return (
    <Dropdown isOpen={dropdownOpen} toggle={toggle}>
      <DropdownToggle tag="button" className="langSwitcher" aria-expanded={dropdownOpen}>
        <img src={currentLang.flag} alt={currentLang.alt} />
      </DropdownToggle>
      <DropdownMenu end className="langSwitcher-menu">
        {LANGUAGES.map((item, index) => (
          <Fragment key={item.code}>
            <DropdownItem onClick={() => handleChangeLang(item.code)}>
              <img src={item.flag} alt="" />{t(item.labelKey)}
            </DropdownItem>
            {index < LANGUAGES.length - 1 && <DropdownItem divider />}
          </Fragment>
        ))}
      </DropdownMenu>
    </Dropdown>
  );
}
