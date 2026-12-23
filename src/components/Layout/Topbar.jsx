import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBars, faMagnifyingGlass, faBell,
} from '@fortawesome/free-solid-svg-icons';

import LanguageDropDown from '../ui/Navbar/LanguageDropDown';
import ProfileDropDown from '../ui/Navbar/profileDropDown';
import ThemeToggle from '../ui/ThemeToggle';
import InstallAppButton from '../ui/InstallAppButton';

export default function Topbar({ onOpenMenu }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [query, setQuery] = useState('');

  // Keep the topbar search in sync when filters are reset (URL query cleared).
  useEffect(() => {
    if (location.pathname === '/transactions') {
      const params = new URLSearchParams(location.search);
      setQuery(params.get('search') || '');
    }
  }, [location.pathname, location.search]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/transactions?search=${encodeURIComponent(trimmed)}` : '/transactions');
  };

  return (
    <header className="app-topbar">
      <div className="topbar-left">
        <button type="button" className="topbar-menu-btn" onClick={onOpenMenu} aria-label="Open menu">
          <FontAwesomeIcon icon={faBars} />
        </button>
        <form className="topbar-search" onSubmit={handleSearch}>
          <FontAwesomeIcon icon={faMagnifyingGlass} className="search-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('topbar_searchPlaceholder')}
            aria-label={t('search')}
          />
        </form>
      </div>
      <div className="topbar-actions">
        <InstallAppButton />
        <ThemeToggle />
        <LanguageDropDown />
        <button type="button" className="topbar-icon-btn d-none d-md-inline-flex" aria-label="Notifications" title={t('notifications')}>
          <FontAwesomeIcon icon={faBell} />
        </button>
        <ProfileDropDown />
      </div>
    </header>
  );
}
