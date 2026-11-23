import React, { useEffect, useState } from 'react';
import { UserPlus, Search, Edit2, Trash2, Eye, Phone, Mail, MapPin } from 'lucide-react';
import { api } from '../services/api';
import Modal from '../components/Modal';

export default function CustomerManagement() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  // Add/Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    address: '',
    password: ''
  });

  // View Details Modal state
  const [viewDetails, setViewDetails] = useState(null);

  const loadCustomers = async (searchTerm = search) => {
    try {
      setLoading(true);
      const res = await api.getCustomers(searchTerm);
      setCustomers(res.customers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers('');
  }, []);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearch(val);
    loadCustomers(val);
  };

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      city: '',
      address: '',
      password: 'Customer@123'
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (cust) => {
    setEditingCustomer(cust);
    setFormData({
      name: cust.name || '',
      email: cust.email || '',
      phone: cust.phone || '',
      city: cust.city || '',
      address: cust.address || '',
      password: ''
    });
    setError('');
    setModalOpen(true);
  };

  const openViewModal = async (custId) => {
    try {
      const res = await api.getCustomerById(custId);
      setViewDetails(res);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage(null);

    try {
      if (editingCustomer) {
        const res = await api.updateCustomer(editingCustomer.id, formData);
        setMessage(res.message);
      } else {
        const res = await api.createCustomer(formData);
        setMessage(res.message);
      }
      setModalOpen(false);
      loadCustomers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (cust) => {
    if (
      !window.confirm(
        `Are you sure you want to delete customer "${cust.name}" (${cust.customer_code}) and all associated records?`
      )
    ) {
      return;
    }
    try {
      setError('');
      const res = await api.deleteCustomer(cust.id);
      setMessage(res.message);
      loadCustomers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Customer Management</h1>
          <p>Add, view, update, search, and manage registered vehicle owners</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal} type="button">
          <UserPlus size={17} /> Add New Customer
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
              placeholder="Search by customer name, code, phone, email, or city..."
              value={search}
              onChange={handleSearch}
            />
          </div>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Showing {customers.length} customers
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer Code</th>
                <th>Customer Name</th>
                <th>Contact Details</th>
                <th>City & Address</th>
                <th>Vehicles</th>
                <th>Bookings</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>
                    No customers match your search criteria.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {c.customer_code}
                    </td>
                    <td style={{ fontWeight: 700 }}>{c.name}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.83rem' }}>
                        <Phone size={13} /> {c.phone}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        <Mail size={13} /> {c.email}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.city || '—'}</div>
                      <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)', maxWidth: 220 }}>
                        {c.address}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-approved">{c.vehicle_count || 0} Vehicles</span>
                    </td>
                    <td>
                      <span className="badge badge-assigned">{c.booking_count || 0} Bookings</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openViewModal(c.id)}
                          title="View Details"
                          type="button"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(c)}
                          title="Edit Customer"
                          type="button"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(c)}
                          title="Delete Customer"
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

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <Modal
          title={editingCustomer ? `Update Customer — ${editingCustomer.customer_code}` : 'Add New Customer'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Customer Full Name *</label>
              <input
                type="text"
                className="form-control"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Rahul Sharma"
                required
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Email Address *</label>
                <input
                  type="email"
                  className="form-control"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="rahul@example.com"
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
                  placeholder="9820112233"
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>City</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="e.g. Mumbai"
                />
              </div>

              {!editingCustomer && (
                <div className="form-group">
                  <label>Initial Portal Password</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Full Residential / Billing Address</label>
              <textarea
                rows="2"
                className="form-control"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Flat / Street / Landmark"
              />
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
                {editingCustomer ? 'Save Changes' : 'Create Customer'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Customer 360 Profile Modal */}
      {viewDetails && (
        <Modal
          title={`Customer Profile — ${viewDetails.customer.name} (${viewDetails.customer.customer_code})`}
          onClose={() => setViewDetails(null)}
          large
        >
          <div style={{ display: 'grid', gap: '1.1rem' }}>
            <div
              style={{
                padding: '1rem',
                background: 'var(--bg-main)',
                borderRadius: 10,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '0.75rem'
              }}
            >
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email</div>
                <div style={{ fontWeight: 600 }}>{viewDetails.customer.email}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Phone</div>
                <div style={{ fontWeight: 600 }}>{viewDetails.customer.phone}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Address</div>
                <div style={{ fontWeight: 600 }}>
                  {viewDetails.customer.address}, {viewDetails.customer.city}
                </div>
              </div>
            </div>

            <div>
              <h4 style={{ marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                Registered Vehicles ({viewDetails.vehicles.length})
              </h4>
              {viewDetails.vehicles.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No vehicles registered.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Reg. Number</th>
                      <th>Brand & Model</th>
                      <th>Type</th>
                      <th>Year</th>
                      <th>Fuel</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewDetails.vehicles.map((v) => (
                      <tr key={v.id}>
                        <td style={{ fontWeight: 700 }}>{v.registration_number}</td>
                        <td>{v.brand} {v.model}</td>
                        <td>{v.vehicle_type}</td>
                        <td>{v.manufacturing_year}</td>
                        <td>{v.fuel_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
