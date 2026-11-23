const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('vsm_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({
    success: false,
    message: 'Unexpected server response.'
  }));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) =>
    request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  // Dashboard
  getDashboard: () => request('/dashboard'),

  // Customers (Admin)
  getCustomers: (search = '') =>
    request(`/customers?search=${encodeURIComponent(search)}`),
  getCustomerById: (id) => request(`/customers/${id}`),
  createCustomer: (payload) =>
    request('/customers', { method: 'POST', body: JSON.stringify(payload) }),
  updateCustomer: (id, payload) =>
    request(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCustomer: (id) =>
    request(`/customers/${id}`, { method: 'DELETE' }),

  // Vehicles
  getVehicles: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/vehicles${qs ? `?${qs}` : ''}`);
  },
  createVehicle: (payload) =>
    request('/vehicles', { method: 'POST', body: JSON.stringify(payload) }),
  updateVehicle: (id, payload) =>
    request(`/vehicles/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteVehicle: (id) =>
    request(`/vehicles/${id}`, { method: 'DELETE' }),

  // Services
  getServices: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/services${qs ? `?${qs}` : ''}`);
  },
  createService: (payload) =>
    request('/services', { method: 'POST', body: JSON.stringify(payload) }),
  updateService: (id, payload) =>
    request(`/services/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteService: (id) =>
    request(`/services/${id}`, { method: 'DELETE' }),

  // Mechanics
  getMechanics: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/mechanics${qs ? `?${qs}` : ''}`);
  },
  createMechanic: (payload) =>
    request('/mechanics', { method: 'POST', body: JSON.stringify(payload) }),
  updateMechanic: (id, payload) =>
    request(`/mechanics/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMechanic: (id) =>
    request(`/mechanics/${id}`, { method: 'DELETE' }),

  // Bookings
  getBookings: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/bookings${qs ? `?${qs}` : ''}`);
  },
  getBookingById: (id) => request(`/bookings/${id}`),
  createBooking: (payload) =>
    request('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  updateBookingStatus: (id, payload) =>
    request(`/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteBooking: (id) =>
    request(`/bookings/${id}`, { method: 'DELETE' }),

  // Billing & Payments
  getInvoices: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/billing/invoices${qs ? `?${qs}` : ''}`);
  },
  getInvoiceById: (id) => request(`/billing/invoices/${id}`),
  generateInvoice: (payload) =>
    request('/billing/invoices', { method: 'POST', body: JSON.stringify(payload) }),
  payInvoice: (id, payload) =>
    request(`/billing/invoices/${id}/pay`, { method: 'POST', body: JSON.stringify(payload) }),
  getPayments: () => request('/billing/payments'),

  // Service History
  getHistory: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/history${qs ? `?${qs}` : ''}`);
  }
};
