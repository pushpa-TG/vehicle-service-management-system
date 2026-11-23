import React, { useEffect, useState } from 'react';
import { Car, Plus, Search, Edit2, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import Modal from '../components/Modal';

const VEHICLE_TYPES = [
  'Hatchback',
  'Sedan',
  'SUV',
  'MUV',
  'Luxury',
  'Pickup',
  'Two-Wheeler',
  'Commercial'
];
const FUEL_TYPES = ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG'];

export default function VehicleManagement() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [vehicles, setVehicles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [fuelFilter, setFuelFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState({
    customer_id: '',
    registration_number: '',
    brand: '',
    model: '',
    vehicle_type: 'SUV',
    manufacturing_year: 2023,
    fuel_type: 'Petrol',
    color: 'White',
    mileage_km: 15000
  });

  const loadVehicles = async (q = search, fuel = fuelFilter, vType = typeFilter) => {
    try {
      setLoading(true);
      const res = await api.getVehicles({
        search: q,
        fuelType: fuel,
        vehicleType: vType
      });
      setVehicles(res.vehicles || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
    if (isAdmin) {
      api.getCustomers().then((res) => setCustomers(res.customers || [])).catch(() => {});
    }
  }, [isAdmin]);

  const openAddModal = () => {
    setEditingVehicle(null);
    setFormData({
      customer_id: isAdmin ? customers[0]?.id || '' : user?.customer_id || '',
      registration_number: '',
      brand: '',
      model: '',
      vehicle_type: 'SUV',
      manufacturing_year: 2024,
      fuel_type: 'Petrol',
      color: 'Pearl White',
      mileage_km: 10000
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (veh) => {
    setEditingVehicle(veh);
    setFormData({
      customer_id: veh.customer_id,
      registration_number: veh.registration_number,
      brand: veh.brand,
      model: veh.model,
      vehicle_type: veh.vehicle_type,
      manufacturing_year: veh.manufacturing_year,
      fuel_type: veh.fuel_type,
      color: veh.color || '',
      mileage_km: veh.mileage_km || 0
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage(null);

    try {
      if (editingVehicle) {
        const res = await api.updateVehicle(editingVehicle.id, formData);
        setMessage(res.message);
      } else {
        const res = await api.createVehicle(formData);
        setMessage(res.message);
      }
      setModalOpen(false);
      loadVehicles();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (veh) => {
    if (
      !window.confirm(
        `Delete vehicle "${veh.registration_number}" (${veh.brand} ${veh.model})?`
      )
    ) {
      return;
    }
    try {
      const res = await api.deleteVehicle(veh.id);
      setMessage(res.message);
      loadVehicles();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{isAdmin ? 'Vehicle Management' : 'My Registered Vehicles'}</h1>
          <p>
            Manage vehicle registration numbers, brand & model, fuel type, manufacturing year, and owner info
          </p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal} type="button">
          <Plus size={17} /> Add Vehicle Details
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
              placeholder="Search registration no, brand, model, or owner..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                loadVehicles(e.target.value, fuelFilter, typeFilter);
              }}
            />
          </div>

          <div className="filter-group">
            <select
              className="form-control"
              value={fuelFilter}
              onChange={(e) => {
                setFuelFilter(e.target.value);
                loadVehicles(search, e.target.value, typeFilter);
              }}
            >
              <option value="">All Fuel Types</option>
              {FUEL_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <select
              className="form-control"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                loadVehicles(search, fuelFilter, e.target.value);
              }}
            >
              <option value="">All Vehicle Types</option>
              {VEHICLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Registration No.</th>
                <th>Brand & Model</th>
                <th>Vehicle Type</th>
                <th>Mfg. Year</th>
                <th>Fuel Type</th>
                <th>Odometer (km)</th>
                {isAdmin && <th>Customer Information</th>}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} style={{ textAlign: 'center', padding: '2rem' }}>
                    Loading vehicles...
                  </td>
                </tr>
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} style={{ textAlign: 'center', padding: '2rem' }}>
                    No vehicles found.
                  </td>
                </tr>
              ) : (
                vehicles.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <span
                        style={{
                          fontWeight: 800,
                          color: 'var(--primary)',
                          background: 'var(--primary-light)',
                          padding: '0.28rem 0.6rem',
                          borderRadius: 6,
                          border: '1px solid var(--primary-border)'
                        }}
                      >
                        {v.registration_number}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>
                        {v.brand} {v.model}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        Color: {v.color || 'Standard'}
                      </div>
                    </td>
                    <td>{v.vehicle_type}</td>
                    <td style={{ fontWeight: 600 }}>{v.manufacturing_year}</td>
                    <td>
                      <span className="badge badge-approved">{v.fuel_type}</span>
                    </td>
                    <td>{Number(v.mileage_km || 0).toLocaleString('en-IN')} km</td>
                    {isAdmin && (
                      <td>
                        <div style={{ fontWeight: 600 }}>{v.customer_name}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {v.customer_code} • {v.customer_phone}
                        </div>
                      </td>
                    )}
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(v)}
                          title="Edit Vehicle"
                          type="button"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(v)}
                          title="Delete Vehicle"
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

      {/* Add / Edit Vehicle Modal */}
      {modalOpen && (
        <Modal
          title={editingVehicle ? `Edit Vehicle — ${editingVehicle.registration_number}` : 'Add Vehicle Details'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit}>
            {isAdmin && (
              <div className="form-group">
                <label>Customer Owner *</label>
                <select
                  className="form-control"
                  value={formData.customer_id}
                  onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                  required
                >
                  <option value="">-- Select Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.customer_code} — {c.phone})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-grid">
              <div className="form-group">
                <label>Registration Number *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. MH-02-FQ-4512"
                  value={formData.registration_number}
                  onChange={(e) =>
                    setFormData({ ...formData, registration_number: e.target.value.toUpperCase() })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Vehicle Type *</label>
                <select
                  className="form-control"
                  value={formData.vehicle_type}
                  onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                >
                  {VEHICLE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Vehicle Brand *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Hyundai, Tata, Honda"
                  value={formData.brand}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Vehicle Model *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Creta SX, Nexon EV"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Manufacturing Year *</label>
                <input
                  type="number"
                  min="1995"
                  max="2027"
                  className="form-control"
                  value={formData.manufacturing_year}
                  onChange={(e) =>
                    setFormData({ ...formData, manufacturing_year: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Fuel Type *</label>
                <select
                  className="form-control"
                  value={formData.fuel_type}
                  onChange={(e) => setFormData({ ...formData, fuel_type: e.target.value })}
                >
                  {FUEL_TYPES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Exterior Color</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Titan Grey"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Current Odometer Reading (km)</label>
                <input
                  type="number"
                  min="0"
                  className="form-control"
                  value={formData.mileage_km}
                  onChange={(e) => setFormData({ ...formData, mileage_km: e.target.value })}
                />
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
                {editingVehicle ? 'Update Vehicle' : 'Save Vehicle'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
