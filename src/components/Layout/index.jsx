import { useState } from 'react';
import NavBar from './Navbar';
import Topbar from './Topbar';
import { Container } from 'reactstrap';
import ProtectedRoute from './ProtectedRoute';
import Footer from './Footer';

export default function Layout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <Container fluid id="layoutContainer" className="app-shell p-0 m-0">
            <ProtectedRoute>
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
