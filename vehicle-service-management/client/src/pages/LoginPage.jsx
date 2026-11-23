import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wrench, ShieldCheck, UserCheck, Lock, Mail } from 'lucide-react';
import { useAuth } from '../services/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    try {
      setSubmitting(true);
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    setError('');
    if (role === 'admin') {
      setEmail('admin@autocarservice.com');
      setPassword('Admin@123');
    } else {
      setEmail('rahul.sharma@gmail.com');
      setPassword('Customer@123');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div className="brand-logo" style={{ width: 48, height: 48 }}>
              <Wrench size={26} />
            </div>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>AutoCare Pro</div>
              <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                Vehicle Service Management System
              </div>
            </div>
          </div>

          <div style={{ marginTop: '4rem' }}>
            <h1 style={{ fontSize: '2.35rem', fontWeight: 800, lineHeight: 1.2, marginBottom: '1rem' }}>
              Smart Workshop & Vehicle Servicing Platform
            </h1>
            <p style={{ fontSize: '1.02rem', opacity: 0.88, maxWidth: 480 }}>
              End-to-end management for vehicle service bookings, real-time status tracking,
              mechanic dispatch, spare parts billing, and digital service history.
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '1rem', borderRadius: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Admin Control Center</div>
            <div style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: 4 }}>
              Manage customers, vehicles, mechanics, service pricing, and GST invoicing.
            </div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '1rem', borderRadius: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Customer Self-Service</div>
            <div style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: 4 }}>
              Register vehicles, book multi-point services, track live bay status & pay bills.
            </div>
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <div style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Sign In to Your Account</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 4 }}>
              Enter your credentials to access the Admin or Customer dashboard
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  className="form-control"
                  style={{ width: '100%', paddingLeft: '2.3rem' }}
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Mail
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '0.8rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)'
                  }}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  className="form-control"
                  style={{ width: '100%', paddingLeft: '2.3rem' }}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Lock
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '0.8rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)'
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem' }}
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="demo-credentials-box">
            <div style={{ fontWeight: 700, marginBottom: '0.55rem', color: 'var(--text-main)' }}>
              Quick Fill Sample Credentials:
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('admin')}
              >
                <ShieldCheck size={15} /> Admin Login (Admin@123)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('customer')}
              >
                <UserCheck size={15} /> Customer Login (Customer@123)
              </button>
            </div>
            <div style={{ marginTop: '0.55rem', color: 'var(--text-muted)', fontSize: '0.77rem' }}>
              <div><strong>Admin:</strong> admin@autocarservice.com / Admin@123</div>
              <div><strong>Customer:</strong> rahul.sharma@gmail.com / Customer@123</div>
            </div>
          </div>

          <p style={{ textAlign: 'center', marginTop: '1.35rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            New vehicle owner?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>
              Create a Customer Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
