import React, { useEffect, useState } from 'react';
import { Wrench, Plus, Search, Edit2, Trash2, Clock } from 'lucide-react';
import { api } from '../services/api';
import Modal from '../components/Modal';

export default function ServiceManagement() {
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formData, setFormData] = useState({
    service_name: '',
    category: 'Periodic Maintenance',
    description: '',
    base_price: '',
    estimated_duration_mins: 60,
    is_active: true
  });

  const loadServices = async (q = search) => {
    try {
      setLoading(true);
      const res = await api.getServices({ search: q });
      setServices(res.services || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices('');
  }, []);

  const openAddModal = () => {
    setEditingService(null);
    setFormData({
      service_name: '',
      category: 'Periodic Maintenance',
      description: '',
      base_price: '',
      estimated_duration_mins: 90,
      is_active: true
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (srv) => {
    setEditingService(srv);
    setFormData({
      service_name: srv.service_name,
      category: srv.category,
      description: srv.description || '',
      base_price: srv.base_price,
      estimated_duration_mins: srv.estimated_duration_mins || 60,
      is_active: Boolean(srv.is_active)
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage(null);

    try {
      if (editingService) {
        const res = await api.updateService(editingService.id, formData);
        setMessage(res.message);
      } else {
        const res = await api.createService(formData);
        setMessage(res.message);
      }
      setModalOpen(false);
      loadServices();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (srv) => {
    if (!window.confirm(`Delete service type "${srv.service_name}"?`)) return;
    try {
      setError('');
      const res = await api.deleteService(srv.id);
      setMessage(res.message);
      loadServices();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Service Catalog & Pricing Management</h1>
          <p>
            Configure standard workshop service packages, estimated turnaround durations, and base prices
          </p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal} type="button">
          <Plus size={17} /> Add New Service Type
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
              placeholder="Search service name, category, or code..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                loadServices(e.target.value);
              }}
            />
          </div>
          <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Total Service Packages: {services.length}
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Service Type</th>
                <th>Category</th>
                <th>Scope & Description</th>
                <th>Est. Duration</th>
                <th>Base Price (₹)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>
                    Loading service catalog...
                  </td>
                </tr>
              ) : (
                services.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{s.service_code}</td>
                    <td style={{ fontWeight: 700 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Wrench size={15} color="var(--primary)" />
                        <span>{s.service_name}</span>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-approved">{s.category}</span>
                    </td>
                    <td style={{ maxWidth: 320, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {s.description}
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.82rem' }}>
                        <Clock size={14} /> {s.estimated_duration_mins} mins
                      </span>
                    </td>
                    <td style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                      ₹{Number(s.base_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <span className={`badge ${s.is_active ? 'badge-completed' : 'badge-cancelled'}`}>
                        {s.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(s)}
                          title="Edit Service & Price"
                          type="button"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(s)}
                          title="Delete Service"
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

      {modalOpen && (
        <Modal
          title={editingService ? `Update Service — ${editingService.service_name}` : 'Add New Service Type'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Service Name *</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Wheel Alignment & Balancing"
                value={formData.service_name}
                onChange={(e) => setFormData({ ...formData, service_name: e.target.value })}
                required
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Category *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Periodic Maintenance"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Base Price (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-control"
                  placeholder="e.g. 2499"
                  value={formData.base_price}
                  onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Estimated Duration (Minutes)</label>
                <input
                  type="number"
                  min="15"
                  className="form-control"
                  value={formData.estimated_duration_mins}
                  onChange={(e) =>
                    setFormData({ ...formData, estimated_duration_mins: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Availability Status</label>
                <select
                  className="form-control"
                  value={formData.is_active ? '1' : '0'}
                  onChange={(e) =>
                    setFormData({ ...formData, is_active: e.target.value === '1' })
                  }
                >
                  <option value="1">Active (Visible for Booking)</option>
                  <option value="0">Inactive (Hidden)</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Service Inclusion Description</label>
              <textarea
                rows="3"
                className="form-control"
                placeholder="Detailed description of checkpoints and parts covered..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                {editingService ? 'Update Service' : 'Add Service'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
