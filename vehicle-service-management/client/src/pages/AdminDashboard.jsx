import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Car,
  CalendarCheck,
  Clock,
  CheckCircle2,
  IndianRupee,
  BarChart3,
  PieChart,
  ArrowRight
} from 'lucide-react';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboard() {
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
    return <div className="card card-body">Loading workshop analytics...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const stats = data?.stats || {};
  const serviceDemand = data?.charts?.serviceDemand || [];
  const statusBreakdown = data?.charts?.statusBreakdown || [];
  const revenueTrend = data?.charts?.revenueTrend || [];
  const maxServiceCount = Math.max(1, ...serviceDemand.map((s) => Number(s.bookings_count || 0)));
  const maxInvoiceRev = Math.max(1, ...revenueTrend.map((r) => Number(r.total_amount || 0)));

  const statusColors = {
    Completed: '#10b981',
    'In Progress': '#0284c7',
    Assigned: '#7c3aed',
    Approved: '#2563eb',
    Pending: '#f59e0b',
    Cancelled: '#ef4444'
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Workshop Overview</h1>
          <p>Real-time metrics for customers, vehicles, service bookings, and workshop revenue</p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <Link to="/bookings" className="btn btn-primary">
            + New Service Booking
          </Link>
          <Link to="/status-tracking" className="btn btn-secondary">
            Manage Bay Status
          </Link>
        </div>
      </div>

      {/* 6 Main KPI Statistic Cards */}
      <div className="stats-grid">
        <StatCard
          label="Total Customers"
          value={stats.totalCustomers}
          subtext="Registered vehicle owners"
          icon={Users}
          color="#2563eb"
          bg="#eff6ff"
        />
        <StatCard
          label="Total Vehicles"
          value={stats.totalVehicles}
          subtext="Active fleet in database"
          icon={Car}
          color="#0284c7"
          bg="#e0f2fe"
        />
        <StatCard
          label="Total Service Bookings"
          value={stats.totalBookings}
          subtext="All-time service appointments"
          icon={CalendarCheck}
          color="#7c3aed"
          bg="#f5f3ff"
        />
        <StatCard
          label="Pending & Active Services"
          value={stats.pendingServices}
          subtext="Pending / Assigned / In Progress"
          icon={Clock}
          color="#d97706"
          bg="#fffbeb"
        />
        <StatCard
          label="Completed Services"
          value={stats.completedServices}
          subtext="Delivered & archived in history"
          icon={CheckCircle2}
          color="#059669"
          bg="#ecfdf5"
        />
        <StatCard
          label="Total Revenue"
          value={`₹${Number(stats.totalRevenue || 0).toLocaleString('en-IN')}`}
          subtext="From paid GST invoices"
          icon={IndianRupee}
          color="#10b981"
          bg="#ecfdf5"
        />
      </div>

      {/* Charts Section */}
      <div className="charts-grid">
        {/* Chart 1: Service Demand & Revenue Breakdown */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div className="card-title">
              <BarChart3 size={18} color="var(--primary)" />
              <span>Service Types Demand & Revenue</span>
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {serviceDemand.map((srv, idx) => {
                const pct = Math.round((Number(srv.bookings_count || 0) / maxServiceCount) * 100);
                return (
                  <div key={idx}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.84rem',
                        marginBottom: 4
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{srv.name}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        <strong>{srv.bookings_count}</strong> bookings • ₹
                        {Number(srv.revenue || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div
                      style={{
                        height: 9,
                        background: 'var(--bg-main)',
                        borderRadius: 999,
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.max(pct, 6)}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #2563eb, #0ea5e9)',
                          borderRadius: 999
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Chart 2: Booking Status Distribution & Invoice Revenue SVG Bar Chart */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div className="card-title">
              <PieChart size={18} color="var(--primary)" />
              <span>Booking Status & Invoice Revenue Trend</span>
            </div>
          </div>
          <div className="card-body">
            {/* Status Pills Summary */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                gap: '0.65rem',
                marginBottom: '1.35rem'
              }}
            >
              {statusBreakdown.map((st, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.7rem',
                    borderRadius: 10,
                    background: 'var(--bg-main)',
                    borderLeft: `4px solid ${statusColors[st.status] || '#3b82f6'}`
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {st.status}
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 2 }}>
                    {st.count}
                  </div>
                </div>
              ))}
            </div>

            {/* SVG Vertical Bar Chart for Invoices */}
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.65rem' }}>
              RECENT INVOICE TOTALS (₹)
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                height: 145,
                gap: '0.6rem',
                paddingTop: '1rem',
                borderBottom: '1px solid var(--border-color)'
              }}
            >
              {revenueTrend.map((inv, idx) => {
                const barHeight = Math.max(
                  18,
                  Math.round((Number(inv.total_amount) / maxInvoiceRev) * 110)
                );
                return (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      ₹{Math.round(inv.total_amount)}
                    </span>
                    <div
                      title={`${inv.invoice_number} (${inv.customer_name}): ₹${inv.total_amount}`}
                      style={{
                        width: '100%',
                        maxWidth: 42,
                        height: barHeight,
                        borderRadius: '6px 6px 0 0',
                        background:
                          inv.payment_status === 'Paid'
                            ? 'linear-gradient(180deg, #10b981, #059669)'
                            : 'linear-gradient(180deg, #f59e0b, #d97706)'
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '0.6rem',
                marginTop: 6
              }}
            >
              {revenueTrend.map((inv, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    fontSize: '0.68rem',
                    color: 'var(--text-muted)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {inv.invoice_number.replace('INV-2026-', '#')}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Recent Service Bookings</div>
          <Link to="/status-tracking" className="btn btn-secondary btn-sm">
            View All Bookings <ArrowRight size={14} />
          </Link>
        </div>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Vehicle</th>
                <th>Service Types</th>
                <th>Service Date</th>
                <th>Mechanic</th>
                <th>Est. Cost</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentBookings || []).map((bk) => (
                <tr key={bk.id}>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{bk.booking_code}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{bk.customer_name}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {bk.customer_phone}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{bk.registration_number}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {bk.brand} {bk.model}
                    </div>
                  </td>
                  <td style={{ maxWidth: 240 }}>{bk.service_names || 'General Service'}</td>
                  <td>{bk.service_date}</td>
                  <td>{bk.mechanic_name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                  <td style={{ fontWeight: 700 }}>₹{Number(bk.estimated_cost).toLocaleString('en-IN')}</td>
                  <td>
                    <StatusBadge status={bk.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
