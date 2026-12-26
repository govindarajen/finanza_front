import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import NavBar from './Navbar';
import Topbar from './Topbar';
import { Container } from 'reactstrap';
import { ToastContainer } from 'react-toastify';
import ProtectedRoute from './ProtectedRoute';
import Footer from './Footer';
import GlobalApiLoader from '../ui/GlobalApiLoader';
import { autoApplyRecurringRequest } from '../../redux/recurring/recurringReducer';
import { getAuthToken } from '../../helpers/authToken';
import { todayStr } from '../../helpers/finance';

const AUTO_APPLY_INTERVAL_MS = 5 * 60 * 1000;
let lastAutoApplyAt = 0;

export default function Layout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const account = useSelector((state) => state.account.value || {});
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const { t } = useTranslation();

    // On entering the app (and when coming back to the tab), generate due
    // occurrences of active recurring rules that are missing.
    useEffect(() => {
        const runAutoApply = () => {
            if (!account.username || !getAuthToken()) return;
            if (Date.now() - lastAutoApplyAt < AUTO_APPLY_INTERVAL_MS) return;
            lastAutoApplyAt = Date.now();
            dispatch(autoApplyRecurringRequest({ today: todayStr() }));
        };
        runAutoApply();
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') runAutoApply();
        };
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => document.removeEventListener('visibilitychange', onVisibilityChange);
    }, [account.username, dispatch]);

    // Monthly reminder: on the chosen day, open the Objectives page and show a notification.
    useEffect(() => {
        const prefs = account.pref?.objectives;
        if (!prefs?.notificationEnabled) return;

        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const daysInMonth = new Date(year, month, 0).getDate();
        const targetDay = Math.min(Math.max(Number(prefs.notificationDay) || 1, 1), daysInMonth);
        if (now.getDate() !== targetDay) return;

        const key = `finanza-obb-reminder-${year}-${String(month).padStart(2, '0')}`;
        try {
            if (localStorage.getItem(key) === '1') return;
            localStorage.setItem(key, '1');
        } catch (e) {
            // ignore storage errors
        }

        const title = t('objectives_reminderTitle');
        const options = {
            body: t('objectives_reminderBody'),
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            tag: 'finanza-objectives-reminder',
            data: { url: '/objectives?reminder=1' },
        };

        if (prefs.pushEnabled !== false && 'Notification' in window && Notification.permission === 'granted') {
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.ready
                    .then((registration) => {
                        if (registration && registration.showNotification) {
                            return registration.showNotification(title, options);
                        }
                        new Notification(title, options);
                        return null;
                    })
                    .catch(() => {
                        try { new Notification(title, options); } catch (e) { /* ignore */ }
                    });
            } else {
                try { new Notification(title, options); } catch (e) { /* ignore */ }
            }
        }

        if (location.pathname !== '/objectives') {
            navigate('/objectives?reminder=1');
        }
    }, [account.pref?.objectives, location.pathname, navigate, t]);

    return (
        <Container fluid id="layoutContainer" className="app-shell p-0 m-0">
            <ProtectedRoute>
                <GlobalApiLoader />
                <ToastContainer />
                <NavBar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
                {sidebarOpen && (
                    <div className="sidebarOverlay" onClick={() => setSidebarOpen(false)} />
                )}
                <div className="app-main">
                    <Topbar onOpenMenu={() => setSidebarOpen(true)} />
                    <main className="app-content">
                        {children}
                    </main>
                    <Footer />
                </div>
            </ProtectedRoute>
        </Container>
    );
}
