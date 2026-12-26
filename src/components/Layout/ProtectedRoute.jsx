import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { getAuthToken } from '../../helpers/authToken';

/**
 * Session token is stored in cookies (see helpers/authToken.js + backend
 * httpOnly cookie). We also rely on the persisted account state for routing;
 * any expired/invalid token is caught by the API client's 401 handler.
 */
export default function ProtectedRoute({ children }) {
    const account = useSelector((state) => state.account.value || {});

    if (!account.username || !getAuthToken()) {
        return <Navigate to="/login" replace />;
    }

    return (
        <>
            {children}
        </>
    );
}
