import React from 'react';
import { Route, Routes } from 'react-router-dom';

import Dashboard from '../pages/Dashboard';
import Layout from '../components/Layout';
import Auth from '../pages/Auth';
import AccountsPage from '../pages/Accounts';
import TransactionsPage from '../pages/Transactions';
import RecurringPage from '../pages/Recurring';
import CarPage from '../pages/Car';
import StatsPage from '../pages/Stats';
import ObjectivesPage from '../pages/Objectives';
import SettingPage from '../pages/Settings';
import AdminPanel from '../pages/AdminPanel';
import IndexPage from '../pages/Index';
import ResetPassword from '../pages/ResetPassword';
import ForgotPassword from '../pages/ForgotPassword';

const AppRouter = () => {
    return (
        <Routes>
            <Route path="/" element={<IndexPage />} />
            <Route path="/login" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
            <Route path="/transactions" element={<Layout><TransactionsPage /></Layout>} />
            <Route path="/accounts" element={<Layout><AccountsPage /></Layout>} />
            <Route path="/recurring" element={<Layout><RecurringPage /></Layout>} />
            <Route path="/car" element={<Layout><CarPage /></Layout>} />
            <Route path="/stats" element={<Layout><StatsPage /></Layout>} />
            <Route path="/objectives" element={<Layout><ObjectivesPage /></Layout>} />
            <Route path="/settings" element={<Layout><SettingPage /></Layout>} />
            <Route path="/adminpanel" element={<Layout><AdminPanel /></Layout>} />
            <Route path="*" element={<h1>404 - Page Not Found</h1>} />
        </Routes>
    );
};

export default AppRouter;
