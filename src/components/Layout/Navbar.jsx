import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { useLocation, useNavigate } from 'react-router-dom';

import { menuItems, isAdmin } from '../../helpers/configs';

export default function NavBar({ open, onClose }) {
  const navigate = useNavigate();
  const location = useLocation().pathname;
  const { t } = useTranslation();

  const { rights: rawRights } = useSelector((state) => state.account.value || {});
  const rights = Array.isArray(rawRights) ? rawRights : [];

  const visibleItems = menuItems.filter((item) => !item.adminOnly || isAdmin(rights));

  const handleNavigate = (e, path) => {
    e.preventDefault();
    if (typeof onClose === 'function') onClose();
    navigate(path);
  };

  return (
    <aside className={`app-sidebar${open ? ' open' : ''}`}>
      <div className="d-flex align-items-center">
        <a href="/dashboard" className="sidebar-brand" onClick={(e) => handleNavigate(e, '/dashboard')}>
          <img src="/logo.png" alt="FINANZA" />
          <span>
            <span className="sidebar-brand-text">FINANZA</span>
            <span className="sidebar-brand-sub">{t('sidebar_tagline')}</span>
          </span>
        </a>
        <button type="button" className="sidebar-close" onClick={onClose} aria-label="Close menu">
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>

      <div className="sidebar-section-label">{t('sidebar_menu')}</div>
      <nav className="sidebar-nav">
        {visibleItems.map((item) => (
          <a
            key={item.name}
            href={item.path}
            className={`sidebar-link${location === item.path ? ' active' : ''}`}
            onClick={(e) => handleNavigate(e, item.path)}
          >
            <FontAwesomeIcon icon={item.icon} className="sidebar-icon" />
            <span>{t(item.name)}</span>
          </a>
        ))}
      </nav>

      <div className="sidebar-promo">
        <strong>
          <img src="/logo.png" alt="" />
          FINANZA
        </strong>
        {t('sidebar_promoText')}
      </div>
    </aside>
  );
}
