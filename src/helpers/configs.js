import { faHome, faListUl, faWallet, faRepeat, faCar, faChartPie, faChartLine, faGear, faUsers } from '@fortawesome/free-solid-svg-icons';

export const menuItems = [
  { name: 'dashboard', path: '/dashboard', icon: faHome },
  { name: 'transactions', path: '/transactions', icon: faListUl },
  { name: 'accounts', path: '/accounts', icon: faWallet },
  { name: 'recurring', path: '/recurring', icon: faRepeat },
  { name: 'car', path: '/car', icon: faCar },
  { name: 'stats', path: '/stats', icon: faChartPie },
  { name: 'objectives', path: '/objectives', icon: faChartLine },
  { name: 'settings', path: '/settings', icon: faGear },
  { name: 'admin', path: '/adminpanel', icon: faUsers, adminOnly: true },
];

/**
 * Whether a user's rights array grants admin access.
 * Mirrors the backend `isAdmin` (generics/tools.js): admin = '*' or any
 * right containing "admin".
 */
export const isAdmin = (rights) => {
  return Array.isArray(rights) && rights.some(r =>
    typeof r === 'string' && (r === '*' || r.toLowerCase().includes('admin'))
  );
};
