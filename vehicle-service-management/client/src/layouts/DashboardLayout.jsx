import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Car,
  Wrench,
  CalendarPlus,
  UserCog,
  Activity,
  Receipt,
  History,
  UserCircle,
  LogOut,
  Sun,
  Moon,
  Menu
} from 'lucide-react';
import { useAuth } from '../services/AuthContext';

export default function DashboardLayout({ children }) {
  const { user, logout, theme, toggleTheme } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.role === 'admin';

  const adminNavItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/customers', label: 'Customer Management', icon: Users },
    { to: '/vehicles', label: 'Vehicle Management', icon: Car },
    { to: '/services', label: 'Service Catalog & Prices', icon: Wrench },
    { to: '/bookings', label: 'Book Service', icon: CalendarPlus },
    { to: '/mechanics', label: 'Mechanic Management', icon: UserCog },
    { to: '/status-tracking', label: 'Service Status Tracking', icon: Activity },
    { to: '/billing', label: 'Billing & Payments', icon: Receipt },
    { to: '/history', label: 'Service History', icon: History },
    { to: '/profile', label: 'Admin Profile', icon: UserCircle }
  ];

  const customerNavItems = [
    { to: '/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
    { to: '/vehicles', label: 'My Vehicles', icon: Car },
    { to: '/bookings', label: 'Book a Service', icon: CalendarPlus },
    { to: '/status-tracking', label: 'Track Service Status', icon: Activity },
    { to: '/billing', label: 'Invoices & Payments', icon: Receipt },
    { to: '/history', label: 'Service History', icon: History },
    { to: '/profile', label: 'Personal Profile', icon: UserCircle }
  ];

  const navItems = isAdmin ? adminNavItems : customerNavItems;

  const currentTitle =
    navItems.find((item) => location.pathname.startsWith(item.to))?.label || 'Dashboard';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">
            <Wrench size={22} />
          </div>
          <div>
            <div className="brand-title">AutoCare Pro</div>
            <div className="brand-subtitle">
              {isAdmin ? 'Admin Control Center' : 'Customer Service Portal'}
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">
            {isAdmin ? 'Workshop Modules' : 'Customer Menu'}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#fff' }}>
            {user?.name}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.75rem' }}>
            {user?.email}
          </div>
          <button
            onClick={handleLogout}
            className="btn btn-danger btn-sm"
            style={{ width: '100%' }}
            type="button"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setSidebarOpen((o) => !o)}
              style={{ display: 'inline-flex' }}
              title="Toggle Menu"
              type="button"
            >
              <Menu size={18} />
            </button>
            <span className="topbar-title">{currentTitle}</span>
          </div>

          <div className="topbar-right">
            <span className={`role-pill ${isAdmin ? 'admin' : 'customer'}`}>
              {isAdmin ? 'Administrator' : `Customer ${user?.customer_code || ''}`}
            </span>

            <button
              className="btn btn-secondary btn-sm"
              onClick={toggleTheme}
              title="Switch Theme"
              type="button"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
