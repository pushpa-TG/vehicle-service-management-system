import React, { useEffect, useState } from 'react';
import { UserCog, Plus, Search, Edit2, Trash2, Phone, Mail, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';

export default function MechanicManagement() {
  const [mechanics, setMechanics] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMechanic, setEditingMechanic] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    specialization: 'Engine & Transmission Specialist',
    experience_years: 5,
    availability: 'Available',
    hourly_rate: 500
  });

  // Assign Mechanic Modal
  const [assignModal, setAssignModal] = useState(null);
  const [selectedBookingId, setSelectedBookingId] = useState('');

  const loadData = async (q = search, avail = availabilityFilter) => {
    try {
      setLoading(true);
      const [mechRes, bookRes] = await Promise.all([
        api.getMechanics({ search: q, availability: avail }),
        api.getBookings()
      ]);
      setMechanics(mechRes.mechanics || []);
      setBookings(
        (bookRes.bookings || []).filter((b) =>
          ['Pending', 'Approved', 'Assigned', 'In Progress'].includes(b.status)
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingMechanic(null);
    setFormData({
      name: '',
      phone: '',
      email: '',
      specialization: 'Engine & Transmission Specialist',
      experience_years: 5,
      availability: 'Available',
      hourly_rate: 550
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (mech) => {
    setEditingMechanic(mech);
    setFormData({
      name: mech.name,
      phone: mech.phone,
      email: mech.email || '',
      specialization: mech.specialization,
      experience_years: mech.experience_years,
      availability: mech.availability,
      hourly_rate: mech.hourly_rate
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage(null);

    try {
      if (editingMechanic) {
        const res = await api.updateMechanic(editingMechanic.id, formData);
        setMessage(res.message);
      } else {
        const res = await api.createMechanic(formData);
        setMessage(res.message);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (mech) => {
    if (!window.confirm(`Remove mechanic "${mech.name}" (${mech.mechanic_code})?`)) return;
    try {
      const res = await api.deleteMechanic(mech.id);
      setMessage(res.message);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBookingId || !assignModal) return;

    try {
      const res = await api.updateBookingStatus(selectedBookingId, {
        mechanic_id: assignModal.id,
        status: 'Assigned',
        admin_remarks: `Assigned to ${assignModal.name} (${assignModal.specialization})`
      });
      setMessage(res.message);
      setAssignModal(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Mechanic Management & Dispatch</h1>
          <p>
            Manage workshop technicians, specializations, availability status, and assign mechanics to service bookings
          </p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal} type="button">
          <Plus size={17} /> Add New Mechanic
        </button>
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
              placeholder="Search mechanic name, code, phone, or specialization..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                loadData(e.target.value, availabilityFilter);
              }}
            />
          </div>

          <div className="filter-group">
            <select
              className="form-control"
              value={availabilityFilter}
              onChange={(e) => {
                setAvailabilityFilter(e.target.value);
                loadData(search, e.target.value);
              }}
            >
              <option value="">All Availability</option>
              <option value="Available">Available</option>
              <option value="Busy">Busy</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Mechanic Name</th>
                <th>Contact</th>
                <th>Specialization</th>
                <th>Experience</th>
                <th>Hourly Rate</th>
                <th>Active Jobs</th>
                <th>Availability</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '2rem' }}>
                    Loading mechanics...
                  </td>
                </tr>
              ) : (
                mechanics.map((m) => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{m.mechanic_code}</td>
                    <td style={{ fontWeight: 700 }}>{m.name}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
                        <Phone size={13} /> {m.phone}
                      </div>
                      {m.email && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          <Mail size={12} /> {m.email}
                        </div>
                      )}
                    </td>
                    <td>{m.specialization}</td>
                    <td>{m.experience_years} Years</td>
                    <td style={{ fontWeight: 700 }}>₹{Number(m.hourly_rate).toFixed(2)}/hr</td>
                    <td>
                      <span className="badge badge-assigned">{m.active_jobs || 0} Active</span>
                    </td>
                    <td>
                      <StatusBadge status={m.availability} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setAssignModal(m);
                            setSelectedBookingId(bookings[0]?.id || '');
                          }}
                          title="Assign to Service Booking"
                          type="button"
                        >
                          <CheckCircle2 size={14} /> Assign Job
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(m)}
                          title="Edit Mechanic"
                          type="button"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(m)}
                          title="Remove Mechanic"
                          type="button"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Mechanic Modal */}
      {modalOpen && (
        <Modal
          title={editingMechanic ? `Update Mechanic — ${editingMechanic.mechanic_code}` : 'Add New Mechanic'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Mechanic Full Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone Number *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Primary Specialization *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Experience (Years)</label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  className="form-control"
                  value={formData.experience_years}
                  onChange={(e) =>
                    setFormData({ ...formData, experience_years: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Hourly Labor Rate (₹)</label>
                <input
                  type="number"
                  min="100"
                  className="form-control"
                  value={formData.hourly_rate}
                  onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Availability Status</label>
                <select
                  className="form-control"
                  value={formData.availability}
                  onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                >
                  <option value="Available">Available</option>
                  <option value="Busy">Busy</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingMechanic ? 'Update Mechanic' : 'Add Mechanic'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Assign Mechanic to Booking Modal */}
      {assignModal && (
        <Modal
          title={`Assign Mechanic — ${assignModal.name} (${assignModal.mechanic_code})`}
          onClose={() => setAssignModal(null)}
        >
          <form onSubmit={handleAssignSubmit}>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Specialization: <strong>{assignModal.specialization}</strong>
            </p>
            <div className="form-group">
              <label>Select Active Service Booking *</label>
              <select
                className="form-control"
                value={selectedBookingId}
                onChange={(e) => setSelectedBookingId(e.target.value)}
                required
              >
                <option value="">-- Select Booking --</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.booking_code} — {b.registration_number} ({b.brand} {b.model}) [{b.status}]
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setAssignModal(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Confirm Assignment
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
