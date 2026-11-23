import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Search, Check, Edit3, Receipt, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

const STATUS_FLOW = ['Pending', 'Approved', 'Assigned', 'In Progress', 'Completed'];
const ALL_STATUSES = ['Pending', 'Approved', 'Assigned', 'In Progress', 'Completed', 'Cancelled'];

export default function ServiceStatusTracking() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [bookings, setBookings] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  // Status update modal for Admin
  const [editingBooking, setEditingBooking] = useState(null);
  const [statusForm, setStatusForm] = useState({
    status: 'Approved',
    mechanic_id: '',
    admin_remarks: ''
  });

  const loadBookings = async (q = search, st = statusFilter) => {
    try {
      setLoading(true);
      const res = await api.getBookings({ search: q, status: st });
      setBookings(res.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
    if (isAdmin) {
      api.getMechanics().then((res) => setMechanics(res.mechanics || [])).catch(() => {});
    }
  }, [isAdmin]);

  const openUpdateModal = (bk) => {
    setEditingBooking(bk);
    setStatusForm({
      status: bk.status,
      mechanic_id: bk.mechanic_id || '',
      admin_remarks: bk.admin_remarks || ''
    });
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!editingBooking) return;
    try {
      setError('');
      const res = await api.updateBookingStatus(editingBooking.id, {
        status: statusForm.status,
        mechanic_id: statusForm.mechanic_id || null,
        admin_remarks: statusForm.admin_remarks
      });
      setMessage(res.message);
      setEditingBooking(null);
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCustomerCancel = async (bk) => {
    if (!window.confirm(`Cancel service booking ${bk.booking_code}?`)) return;
    try {
      const res = await api.updateBookingStatus(bk.id, { status: 'Cancelled' });
      setMessage(res.message);
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteBooking = async (bk) => {
    if (!window.confirm(`Permanently delete booking ${bk.booking_code}?`)) return;
    try {
      const res = await api.deleteBooking(bk.id);
      setMessage(res.message);
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  const getStepState = (currentStatus, stepName) => {
    if (currentStatus === 'Cancelled') return '';
    const currentIdx = STATUS_FLOW.indexOf(currentStatus);
    const stepIdx = STATUS_FLOW.indexOf(stepName);
    if (stepIdx < currentIdx || currentStatus === 'Completed') return 'done';
    if (stepIdx === currentIdx) return 'current';
    return '';
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Service Status Tracking</h1>
          <p>
            Track live workshop stage progression from Pending → Approved → Assigned → In Progress → Completed
          </p>
        </div>
      </div>

      {message && (
        <div className="alert alert-success">
          <span>{message}</span>
          <button className="btn btn-sm btn-secondary" onClick={() => setMessage(null)}>
            Dismiss
          </button>
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search by Booking ID, vehicle reg no, customer, or problem..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                loadBookings(e.target.value, statusFilter);
              }}
            />
          </div>

          <div className="filter-group">
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                loadBookings(search, e.target.value);
              }}
            >
              <option value="">All Service Statuses</option>
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card card-body">Loading service status records...</div>
      ) : bookings.length === 0 ? (
        <div className="card card-body" style={{ textAlign: 'center', padding: '2.5rem' }}>
          No service bookings found matching your filter.
        </div>
      ) : (
        bookings.map((bk) => (
          <div className="card" key={bk.id}>
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--primary)' }}>
                  {bk.booking_code}
                </span>
                <StatusBadge status={bk.status} />
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <strong>{bk.registration_number}</strong> — {bk.brand} {bk.model}
                </span>
                {isAdmin && (
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    • Customer: <strong>{bk.customer_name}</strong> ({bk.customer_phone})
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {isAdmin && (
                  <>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => openUpdateModal(bk)}
                      type="button"
                    >
                      <Edit3 size={14} /> Update Status / Mechanic
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => navigate(`/billing?bookingId=${bk.id}`)}
                      type="button"
                    >
                      <Receipt size={14} /> {bk.invoice_id ? 'View Invoice' : 'Generate Invoice'}
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteBooking(bk)}
                      type="button"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
                {!isAdmin && bk.status === 'Pending' && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleCustomerCancel(bk)}
                    type="button"
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>

            <div className="card-body">
              {/* Visual 5-Stage Progress Stepper */}
              {bk.status !== 'Cancelled' && (
                <div className="status-stepper">
                  {STATUS_FLOW.map((step, idx) => {
                    const stepState = getStepState(bk.status, step);
                    return (
                      <div key={step} className={`step-item ${stepState}`}>
                        <div className="step-circle">
                          {stepState === 'done' ? <Check size={16} /> : idx + 1}
                        </div>
                        <div className="step-label">{step}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1rem',
                  background: 'var(--bg-main)',
                  padding: '0.95rem',
                  borderRadius: 10,
                  fontSize: '0.85rem'
                }}
              >
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    Selected Service Packages
                  </div>
                  <div style={{ fontWeight: 700, marginTop: 2 }}>
                    {bk.service_names || 'General Service'}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    Appointment Date & Slot
                  </div>
                  <div style={{ fontWeight: 700, marginTop: 2 }}>
                    {bk.service_date} ({bk.preferred_time})
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    Assigned Mechanic
                  </div>
                  <div style={{ fontWeight: 700, marginTop: 2 }}>
                    {bk.mechanic_name
                      ? `${bk.mechanic_name} (${bk.mechanic_code})`
                      : 'Pending Mechanic Assignment'}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    Estimated Cost / Invoice Status
                  </div>
                  <div style={{ fontWeight: 700, marginTop: 2 }}>
                    ₹{Number(bk.estimated_cost).toLocaleString('en-IN')}{' '}
                    {bk.invoice_number && (
                      <span style={{ color: 'var(--primary)' }}>
                        ({bk.invoice_number} — {bk.invoice_payment_status})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {(bk.problem_description || bk.admin_remarks) && (
                <div
                  style={{
                    marginTop: '0.85rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: '0.85rem',
                    fontSize: '0.83rem'
                  }}
                >
                  {bk.problem_description && (
                    <div>
                      <strong>Customer Problem Description:</strong> {bk.problem_description}
                    </div>
                  )}
                  {bk.admin_remarks && (
                    <div style={{ color: 'var(--primary)' }}>
                      <strong>Workshop Engineer Remarks:</strong> {bk.admin_remarks}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))
      )}

      {/* Admin Status & Mechanic Update Modal */}
      {editingBooking && (
        <Modal
          title={`Update Service Status — ${editingBooking.booking_code}`}
          onClose={() => setEditingBooking(null)}
        >
          <form onSubmit={handleStatusUpdate}>
            <div className="form-group">
              <label>Service Status *</label>
              <select
                className="form-control"
                value={statusForm.status}
                onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Assigned Mechanic</label>
              <select
                className="form-control"
                value={statusForm.mechanic_id}
                onChange={(e) => setStatusForm({ ...statusForm, mechanic_id: e.target.value })}
              >
                <option value="">-- Unassigned --</option>
                {mechanics.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.specialization}) [{m.availability}]
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Workshop Status Notes / Engineer Remarks</label>
              <textarea
                rows="3"
                className="form-control"
                placeholder="Enter bay progress, parts replaced, or completion remarks..."
                value={statusForm.admin_remarks}
                onChange={(e) =>
                  setStatusForm({ ...statusForm, admin_remarks: e.target.value })
                }
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditingBooking(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Status Update
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
