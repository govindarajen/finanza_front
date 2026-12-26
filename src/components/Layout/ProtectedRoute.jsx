import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';

/**
 * Auth is carried by an httpOnly cookie, so it cannot (and should not) be
 * read from JavaScript. We rely on the persisted account state (restored by
 * redux-persist) for client-side routing; any expired/invalid cookie is
 * caught by the API client's 401 handler.
 */
export default function ProtectedRoute({ children }) {
    const account = useSelector((state) => state.account.value || {});

    if (!account.username) {
        return <Navigate to="/login" replace />;
    }

    return (
        <>
            {children}
        </>
    );
}
