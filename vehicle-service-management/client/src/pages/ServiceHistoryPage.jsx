import React, { useEffect, useState } from 'react';
import { History, Search, Car, Wrench, IndianRupee } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function ServiceHistoryPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = async (q = search) => {
    try {
      setLoading(true);
      const res = await api.getHistory({ search: q });
      setHistory(res.history || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory('');
  }, []);

  const totalHistoricalSpend = history.reduce(
    (sum, item) => sum + Number(item.amount_paid || 0),
    0
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Vehicle Service History Log</h1>
          <p>
            Permanent log of completed vehicle maintenance records, work performed, odometer readings, and amounts paid
          </p>
        </div>
        <div
          style={{
            background: 'var(--bg-card)',
            padding: '0.65rem 1.1rem',
            borderRadius: 10,
            border: '1px solid var(--border-color)',
            fontWeight: 700,
            fontSize: '0.9rem'
          }}
        >
          Total Completed Value:{' '}
          <span style={{ color: 'var(--success)' }}>
            ₹{totalHistoricalSpend.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search by vehicle registration no, brand, service type, or customer..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                loadHistory(e.target.value);
              }}
            />
          </div>
          <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Archived Records: {history.length}
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Booking Ref</th>
                <th>Vehicle Information</th>
                {isAdmin && <th>Customer</th>}
                <th>Service Date</th>
                <th>Service Types Performed</th>
                <th>Work Done Notes & Odometer</th>
                <th>Mechanic</th>
                <th>Amount Paid</th>
                <th>Service Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} style={{ textAlign: 'center', padding: '2rem' }}>
                    Loading service history...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} style={{ textAlign: 'center', padding: '2rem' }}>
                    No completed service history records found.
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h.id}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {h.booking_code}
                      {h.invoice_number && (
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          {h.invoice_number}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{h.registration_number}</div>
                      <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                        {h.brand} {h.model} ({h.fuel_type})
                      </div>
                    </td>
                    {isAdmin && (
                      <td>
                        <div style={{ fontWeight: 600 }}>{h.customer_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {h.customer_phone}
                        </div>
                      </td>
                    )}
                    <td>
                      <div>{h.service_date}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        Done: {h.completed_date}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, maxWidth: 210 }}>
                      {h.service_types_summary}
                    </td>
                    <td style={{ maxWidth: 260 }}>
                      <div style={{ fontSize: '0.82rem' }}>{h.work_done_notes}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        Odometer: {Number(h.odometer_reading || 0).toLocaleString('en-IN')} km
                      </div>
                    </td>
                    <td>{h.mechanic_name || 'Workshop Team'}</td>
                    <td style={{ fontWeight: 800, color: 'var(--success)' }}>
                      ₹{Number(h.amount_paid).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <StatusBadge status={h.service_status} />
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
