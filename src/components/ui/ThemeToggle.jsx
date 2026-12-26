import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMoon, faSun } from '@fortawesome/free-solid-svg-icons';
import { applyTheme, getStoredTheme } from '../../helpers/theme';
import { updateUserPreferencesRequest } from '../../redux/users/userReducer';

export default function ThemeToggle({ className = 'topbar-icon-btn' }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const prefTheme = useSelector((state) => state.account.value?.pref?.theme);
  const isAuthenticated = useSelector((state) => !!state.account.value?.username);

  const [theme, setTheme] = useState(() => {
    const initial = (prefTheme === 'light' || prefTheme === 'dark') ? prefTheme : getStoredTheme();
    return applyTheme(initial);
  });

  useEffect(() => {
    if (prefTheme === 'light' || prefTheme === 'dark') {
      applyTheme(prefTheme);
      setTheme(prefTheme);
    }
  }, [prefTheme]);

  const toggle = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(applyTheme(next));
    if (isAuthenticated) {
      dispatch(updateUserPreferencesRequest({ pref: { theme: next } }));
    }
  };

  const isLight = theme === 'light';
  const label = isLight ? t('theme_toDark') : t('theme_toLight');

  return (
    <button type="button" className={className} onClick={toggle} title={label} aria-label={label}>
      <FontAwesomeIcon icon={isLight ? faMoon : faSun} />
    </button>
  );
}
