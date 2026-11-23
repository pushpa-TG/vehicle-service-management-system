import React, { useState } from 'react';
import { UserCircle, Save, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    address: user?.address || '',
    newPassword: ''
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      setSaving(true);
      const res = await api.updateProfile(formData);
      await refreshProfile();
      setFormData((prev) => ({ ...prev, newPassword: '' }));
      setMessage(res.message || 'Profile updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Personal Profile & Account Security</h1>
          <p>View and update your personal contact details and login password</p>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ maxWidth: 680 }}>
        <div className="card-header">
          <div className="card-title">
            <UserCircle size={20} color="var(--primary)" />
            <span>{user?.name}</span>
          </div>
          <span className={`role-pill ${isAdmin ? 'admin' : 'customer'}`}>
            {isAdmin ? 'Administrator' : `Customer (${user?.customer_code || 'CUST'})`}
          </span>
        </div>

        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Registered Email Address (Read-only)</label>
                <input
                  type="email"
                  className="form-control"
                  value={user?.email || ''}
                  disabled
                />
              </div>
            </div>

            <div className="form-grid">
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

              {!isAdmin && (
                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  />
                </div>
              )}
            </div>

            {!isAdmin && (
              <div className="form-group">
                <label>Residential / Billing Address</label>
                <textarea
                  rows="2"
                  className="form-control"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
            )}

            <div className="form-group">
              <label>Change Password (Optional — leave blank to keep current password)</label>
              <input
                type="password"
                className="form-control"
                placeholder="Enter new password (min 6 characters)"
                value={formData.newPassword}
                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving Profile...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
