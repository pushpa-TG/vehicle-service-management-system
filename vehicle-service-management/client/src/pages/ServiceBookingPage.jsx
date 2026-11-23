import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarPlus, CheckCircle2, Wrench, Clock, Car } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';

export default function ServiceBookingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [vehicles, setVehicles] = useState([]);
  const [services, setServices] = useState([]);
  const [mechanics, setMechanics] = useState([]);

  const [vehicleId, setVehicleId] = useState('');
  const [selectedServices, setSelectedServices] = useState([]);
  const [serviceDate, setServiceDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().split('T')[0];
  });
  const [preferredTime, setPreferredTime] = useState('10:00 AM');
  const [problemDescription, setProblemDescription] = useState('');
  const [mechanicId, setMechanicId] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.getVehicles(),
      api.getServices({ activeOnly: 'true' }),
      isAdmin ? api.getMechanics() : Promise.resolve({ mechanics: [] })
    ])
      .then(([vehRes, srvRes, mechRes]) => {
        const vehList = vehRes.vehicles || [];
        setVehicles(vehList);
        if (vehList.length > 0) setVehicleId(String(vehList[0].id));
        setServices(srvRes.services || []);
        setMechanics(mechRes.mechanics || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  const toggleService = (id) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const estimatedTotal = services
    .filter((s) => selectedServices.includes(s.id))
    .reduce((acc, s) => acc + Number(s.base_price), 0);

  const estimatedDuration = services
    .filter((s) => selectedServices.includes(s.id))
    .reduce((acc, s) => acc + Number(s.estimated_duration_mins || 60), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!vehicleId) {
      setError('Please select a vehicle for servicing.');
      return;
    }
    if (selectedServices.length === 0) {
      setError('Please select at least one service type.');
      return;
    }
    if (!serviceDate) {
      setError('Please choose a preferred service date.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.createBooking({
        vehicle_id: Number(vehicleId),
        service_ids: selectedServices,
        service_date: serviceDate,
        preferred_time: preferredTime,
        problem_description: problemDescription,
        mechanic_id: isAdmin && mechanicId ? Number(mechanicId) : null
      });
      setCreatedBooking(res.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="card card-body">Loading booking form...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Book Vehicle Service Appointment</h1>
          <p>
            Select your vehicle, choose one or more workshop service packages, and receive an instant unique Booking ID
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {createdBooking ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'var(--success-bg)',
                color: 'var(--success)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem'
              }}
            >
              <CheckCircle2 size={34} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
              Service Booking Confirmed!
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Your unique booking reference ID has been generated and saved.
            </p>

            <div
              style={{
                maxWidth: 520,
                margin: '1.5rem auto',
                padding: '1.25rem',
                background: 'var(--bg-main)',
                borderRadius: 12,
                textAlign: 'left',
                border: '1px solid var(--border-color)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Unique Booking ID:</span>
                <strong style={{ color: 'var(--primary)', fontSize: '1.05rem' }}>
                  {createdBooking.booking_code}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Vehicle:</span>
                <strong>
                  {createdBooking.registration_number} ({createdBooking.brand} {createdBooking.model})
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Selected Services:</span>
                <strong>{createdBooking.service_names}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Appointment Slot:</span>
                <strong>
                  {createdBooking.service_date} at {createdBooking.preferred_time}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Estimated Package Cost:</span>
                <strong style={{ color: 'var(--success)' }}>
                  ₹{Number(createdBooking.estimated_cost).toLocaleString('en-IN')}
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem' }}>
              <button
                className="btn btn-primary"
                onClick={() => navigate('/status-tracking')}
                type="button"
              >
                Track Service Status
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setCreatedBooking(null);
                  setSelectedServices([]);
                  setProblemDescription('');
                }}
                type="button"
              >
                Book Another Service
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Car size={18} color="var(--primary)" />
                <span>Step 1: Select Vehicle & Appointment Date</span>
              </div>
              {vehicles.length === 0 && (
                <Link to="/vehicles" className="btn btn-primary btn-sm">
                  + Register a Vehicle First
                </Link>
              )}
            </div>
            <div className="card-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Select Vehicle *</label>
                  <select
                    className="form-control"
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    required
                  >
                    <option value="">-- Choose Vehicle --</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.registration_number} — {v.brand} {v.model} ({v.fuel_type})
                        {isAdmin ? ` [Owner: ${v.customer_name}]` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Preferred Service Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={serviceDate}
                    onChange={(e) => setServiceDate(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Preferred Drop-off Time *</label>
                  <select
                    className="form-control"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                  >
                    <option value="09:00 AM">09:00 AM (Morning Slot)</option>
                    <option value="10:00 AM">10:00 AM (Standard Slot)</option>
                    <option value="11:30 AM">11:30 AM (Mid-Day Slot)</option>
                    <option value="02:00 PM">02:00 PM (Afternoon Slot)</option>
                    <option value="04:00 PM">04:00 PM (Evening Drop-off)</option>
                  </select>
                </div>

                {isAdmin && (
                  <div className="form-group">
                    <label>Assign Mechanic (Optional)</label>
                    <select
                      className="form-control"
                      value={mechanicId}
                      onChange={(e) => setMechanicId(e.target.value)}
                    >
                      <option value="">-- Assign Later --</option>
                      {mechanics.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.specialization}) [{m.availability}]
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Wrench size={18} color="var(--primary)" />
                <span>Step 2: Select Required Service Types *</span>
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>
                Selected: {selectedServices.length} package(s) • Est. Cost: ₹
                {estimatedTotal.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="card-body">
              <div className="service-select-grid">
                {services.map((srv) => {
                  const isSelected = selectedServices.includes(srv.id);
                  return (
                    <div
                      key={srv.id}
                      onClick={() => toggleService(srv.id)}
                      className={`service-option-card ${isSelected ? 'selected' : ''}`}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginBottom: 6
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                          {srv.service_name}
                        </div>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          style={{ width: 17, height: 17, accentColor: 'var(--primary)' }}
                        />
                      </div>
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--text-secondary)',
                          minHeight: 38,
                          marginBottom: 8
                        }}
                      >
                        {srv.description}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderTop: '1px solid var(--border-color)',
                          paddingTop: 8
                        }}
                      >
                        <span style={{ fontWeight: 800, color: 'var(--primary)' }}>
                          ₹{Number(srv.base_price).toLocaleString('en-IN')}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            color: 'var(--text-muted)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3
                          }}
                        >
                          <Clock size={12} /> {srv.estimated_duration_mins}m
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Step 3: Vehicle Problem Description & Submit</div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label>Describe Vehicle Symptoms / Special Instructions *</label>
                <textarea
                  rows="3"
                  className="form-control"
                  placeholder="Describe any unusual noise, warning lights, brake feel, AC performance, or periodic service requirements..."
                  value={problemDescription}
                  onChange={(e) => setProblemDescription(e.target.value)}
                  required
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  marginTop: '1rem',
                  padding: '1rem',
                  background: 'var(--bg-main)',
                  borderRadius: 10
                }}
              >
                <div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Estimated Total Package Cost ({selectedServices.length} services • ~
                    {estimatedDuration} mins)
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary)' }}>
                    ₹{estimatedTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ padding: '0.8rem 1.6rem', fontSize: '0.96rem' }}
                  disabled={submitting}
                >
                  <CalendarPlus size={18} />{' '}
                  {submitting ? 'Submitting Booking...' : 'Confirm & Generate Booking ID'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
