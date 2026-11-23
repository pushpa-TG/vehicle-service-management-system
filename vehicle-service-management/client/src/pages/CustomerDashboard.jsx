import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  CalendarCheck,
  Clock,
  CheckCircle2,
  IndianRupee,
  CalendarPlus,
  Activity
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getDashboard()
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="card card-body">Loading your vehicle service dashboard...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const stats = data?.stats || {};
  const myVehicles = data?.myVehicles || [];
  const recentBookings = data?.recentBookings || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome, {user?.name}!</h1>
          <p>
            Customer ID: <strong>{user?.customer_code || 'CUST'}</strong> • Manage your vehicles,
            book services, and track workshop progress
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <Link to="/bookings" className="btn btn-primary">
            <CalendarPlus size={16} /> Book Vehicle Service
          </Link>
          <Link to="/vehicles" className="btn btn-secondary">
            <Car size={16} /> Manage Vehicles
          </Link>
        </div>
      </div>

      {/* Customer Statistics Cards */}
      <div className="stats-grid">
        <StatCard
          label="My Registered Vehicles"
          value={stats.totalVehicles}
          subtext="Cars & two-wheelers on file"
          icon={Car}
          color="#2563eb"
          bg="#eff6ff"
        />
        <StatCard
          label="Total Bookings"
          value={stats.totalBookings}
          subtext="All service requests"
          icon={CalendarCheck}
          color="#7c3aed"
          bg="#f5f3ff"
        />
        <StatCard
          label="Active / In-Progress"
          value={stats.pendingServices}
          subtext="Currently being processed"
          icon={Clock}
          color="#d97706"
          bg="#fffbeb"
        />
        <StatCard
          label="Completed Services"
          value={stats.completedServices}
          subtext="Past completed maintenance"
          icon={CheckCircle2}
          color="#059669"
          bg="#ecfdf5"
        />
        <StatCard
          label="Total Amount Paid"
          value={`₹${Number(stats.totalSpent || 0).toLocaleString('en-IN')}`}
          subtext={
            stats.unpaidAmount > 0
              ? `Unpaid balance: ₹${stats.unpaidAmount}`
              : 'All invoices settled'
          }
          icon={IndianRupee}
          color="#10b981"
          bg="#ecfdf5"
        />
      </div>

      {/* My Registered Vehicles */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Car size={18} color="var(--primary)" />
            <span>My Registered Vehicles</span>
          </div>
          <Link to="/vehicles" className="btn btn-secondary btn-sm">
            + Add / Edit Vehicles
          </Link>
        </div>
        <div className="card-body">
          {myVehicles.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-secondary)' }}>
              You have not added any vehicles yet.{' '}
              <Link to="/vehicles" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                Add your first vehicle now
              </Link>
              .
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: '1rem'
              }}
            >
              {myVehicles.map((v) => (
                <div
                  key={v.id}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 12,
                    padding: '1rem',
                    background: 'var(--bg-main)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 6
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        color: 'var(--primary)'
                      }}
                    >
                      {v.registration_number}
                    </span>
                    <span className="badge badge-approved">{v.fuel_type}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                    {v.brand} {v.model}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {v.vehicle_type} • Year: {v.manufacturing_year} • {v.mileage_km?.toLocaleString()} km
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Activity size={18} color="var(--primary)" />
            <span>My Service Bookings & Status</span>
          </div>
          <Link to="/status-tracking" className="btn btn-secondary btn-sm">
            Track Live Status
          </Link>
        </div>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Vehicle</th>
                <th>Selected Services</th>
                <th>Service Date</th>
                <th>Assigned Mechanic</th>
                <th>Estimated Cost</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '1.5rem' }}>
                    No service bookings found.
                  </td>
                </tr>
              ) : (
                recentBookings.map((bk) => (
                  <tr key={bk.id}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{bk.booking_code}</td>
                    <td>
                      <strong>{bk.registration_number}</strong> ({bk.brand} {bk.model})
                    </td>
                    <td>{bk.service_names}</td>
                    <td>
                      {bk.service_date} ({bk.preferred_time})
                    </td>
                    <td>{bk.mechanic_name || 'Awaiting Assignment'}</td>
                    <td style={{ fontWeight: 700 }}>₹{Number(bk.estimated_cost).toLocaleString('en-IN')}</td>
                    <td>
                      <StatusBadge status={bk.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
