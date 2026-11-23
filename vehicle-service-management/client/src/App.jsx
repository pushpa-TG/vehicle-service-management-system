import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './services/AuthContext';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboard from './pages/AdminDashboard';
import CustomerDashboard from './pages/CustomerDashboard';
import CustomerManagement from './pages/CustomerManagement';
import VehicleManagement from './pages/VehicleManagement';
import ServiceManagement from './pages/ServiceManagement';
import ServiceBookingPage from './pages/ServiceBookingPage';
import MechanicManagement from './pages/MechanicManagement';
import ServiceStatusTracking from './pages/ServiceStatusTracking';
import BillingPaymentsPage from './pages/BillingPaymentsPage';
import ServiceHistoryPage from './pages/ServiceHistoryPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', fontWeight: 600 }}>
        Initializing AutoCare Pro Session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}

function RoleBasedDashboard() {
  const { user } = useAuth();
  return user?.role === 'admin' ? <AdminDashboard /> : <CustomerDashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <RoleBasedDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/customers"
            element={
              <ProtectedRoute adminOnly>
                <CustomerManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/vehicles"
            element={
              <ProtectedRoute>
                <VehicleManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/services"
            element={
              <ProtectedRoute adminOnly>
                <ServiceManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <ServiceBookingPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/mechanics"
            element={
              <ProtectedRoute adminOnly>
                <MechanicManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/status-tracking"
            element={
              <ProtectedRoute>
                <ServiceStatusTracking />
              </ProtectedRoute>
            }
          />

          <Route
            path="/billing"
            element={
              <ProtectedRoute>
                <BillingPaymentsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <ServiceHistoryPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
