import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Receipt, Plus, Search, Printer, CreditCard, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import InvoiceModal from '../components/InvoiceModal';

export default function BillingPaymentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [searchParams] = useSearchParams();

  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [activeTab, setActiveTab] = useState('invoices');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  // Generate Invoice Modal (Admin)
  const [genModalOpen, setGenModalOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    booking_id: '',
    service_charges: '',
    spare_parts_details: '',
    spare_parts_charges: 0,
    labor_charges: 350,
    discount_amount: 0,
    tax_rate_percent: 9,
    notes: ''
  });

  // View Printable Invoice Modal
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Payment Modal
  const [payModalInvoice, setPayModalInvoice] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [referenceNote, setReferenceNote] = useState('');

  const loadData = async (q = search, st = statusFilter) => {
    try {
      setLoading(true);
      const [invRes, payRes, bookRes] = await Promise.all([
        api.getInvoices({ search: q, paymentStatus: st }),
        api.getPayments(),
        isAdmin ? api.getBookings() : Promise.resolve({ bookings: [] })
      ]);
      setInvoices(invRes.invoices || []);
      setPayments(payRes.payments || []);
      setBookings(bookRes.bookings || []);

      const preselectBookingId = searchParams.get('bookingId');
      if (isAdmin && preselectBookingId) {
        const targetBk = (bookRes.bookings || []).find(
          (b) => String(b.id) === String(preselectBookingId)
        );
        if (targetBk) {
          setInvoiceForm((prev) => ({
            ...prev,
            booking_id: targetBk.id,
            service_charges: targetBk.estimated_cost
          }));
          setGenModalOpen(true);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBookingSelect = (bkId) => {
    const found = bookings.find((b) => String(b.id) === String(bkId));
    setInvoiceForm((prev) => ({
      ...prev,
      booking_id: bkId,
      service_charges: found ? found.estimated_cost : prev.service_charges
    }));
  };

  // Live preview calculation
  const previewSubtotal = Math.max(
    0,
    Number(invoiceForm.service_charges || 0) +
      Number(invoiceForm.spare_parts_charges || 0) +
      Number(invoiceForm.labor_charges || 0) -
      Number(invoiceForm.discount_amount || 0)
  );
  const previewTax = Number(
    ((previewSubtotal * Number(invoiceForm.tax_rate_percent || 0)) / 100).toFixed(2)
  );
  const previewTotal = Number((previewSubtotal + previewTax).toFixed(2));

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    setError('');
    setMessage(null);
    try {
      const res = await api.generateInvoice(invoiceForm);
      setMessage(res.message);
      setGenModalOpen(false);
      setSelectedInvoice(res.invoice);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    if (!payModalInvoice) return;
    setError('');
    setMessage(null);
    try {
      const res = await api.payInvoice(payModalInvoice.id, {
        payment_method: paymentMethod,
        reference_note: referenceNote
      });
      setMessage(res.message);
      setPayModalInvoice(null);
      setSelectedInvoice(res.invoice);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Billing, Invoices & Payments</h1>
          <p>
            Generate itemized GST invoices with spare parts & labor charges, process Cash/UPI/Card payments, and print receipts
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <button
            className={`btn ${activeTab === 'invoices' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('invoices')}
            type="button"
          >
            <Receipt size={16} /> Service Invoices ({invoices.length})
          </button>
          <button
            className={`btn ${activeTab === 'payments' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('payments')}
            type="button"
          >
            <CreditCard size={16} /> Payment Transactions ({payments.length})
          </button>
          {isAdmin && (
            <button
              className="btn btn-primary"
              onClick={() => {
                const firstBk = bookings[0];
                setInvoiceForm({
                  booking_id: firstBk ? firstBk.id : '',
                  service_charges: firstBk ? firstBk.estimated_cost : 0,
                  spare_parts_details: '',
                  spare_parts_charges: 0,
                  labor_charges: 350,
                  discount_amount: 0,
                  tax_rate_percent: 9,
                  notes: 'Thank you for servicing your vehicle at AutoCare Pro!'
                });
                setGenModalOpen(true);
              }}
              type="button"
            >
              <Plus size={16} /> Generate Service Invoice
            </button>
          )}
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

      {activeTab === 'invoices' ? (
        <div className="card">
          <div className="toolbar">
            <div className="search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search invoice number, booking ID, customer, or vehicle..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  loadData(e.target.value, statusFilter);
                }}
              />
            </div>

            <div className="filter-group">
              <select
                className="form-control"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  loadData(search, e.target.value);
                }}
              >
                <option value="">All Payment Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice No.</th>
                  <th>Booking ID</th>
                  <th>Customer & Vehicle</th>
                  <th>Service Charges</th>
                  <th>Spare Parts</th>
                  <th>Labor & Tax</th>
                  <th>Total Amount</th>
                  <th>Payment Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '2rem' }}>
                      Loading invoices...
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '2rem' }}>
                      No invoices generated yet.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td style={{ fontWeight: 800, color: 'var(--primary)' }}>
                        {inv.invoice_number}
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                          {inv.issued_date}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{inv.booking_code}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{inv.customer_name}</div>
                        <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                          {inv.registration_number} ({inv.brand} {inv.model})
                        </div>
                      </td>
                      <td>₹{Number(inv.service_charges).toFixed(2)}</td>
                      <td>
                        <div>₹{Number(inv.spare_parts_charges).toFixed(2)}</div>
                        {inv.spare_parts_details && (
                          <div
                            style={{
                              fontSize: '0.73rem',
                              color: 'var(--text-muted)',
                              maxWidth: 180,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                            title={inv.spare_parts_details}
                          >
                            {inv.spare_parts_details}
                          </div>
                        )}
                      </td>
                      <td>
                        <div>Labor: ₹{Number(inv.labor_charges).toFixed(2)}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Tax: ₹{Number(inv.tax_amount).toFixed(2)}
                        </div>
                      </td>
                      <td style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--primary)' }}>
                        ₹{Number(inv.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td>
                        <StatusBadge status={inv.payment_status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedInvoice(inv)}
                            type="button"
                          >
                            <Printer size={14} /> View / Print
                          </button>
                          {inv.payment_status !== 'Paid' && (
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setPayModalInvoice(inv);
                                setPaymentMethod('UPI');
                                setReferenceNote('');
                              }}
                              type="button"
                            >
                              <CheckCircle2 size={14} /> Pay
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Payments Log Table */
        <div className="card">
          <div className="card-header">
            <div className="card-title">Completed Payment Transactions</div>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Invoice No.</th>
                  <th>Customer</th>
                  <th>Vehicle</th>
                  <th>Method</th>
                  <th>Amount Paid</th>
                  <th>Payment Date</th>
                  <th>Reference Note</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>
                      No payment transactions recorded.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                        {p.transaction_code}
                      </td>
                      <td style={{ fontWeight: 600 }}>{p.invoice_number}</td>
                      <td>{p.customer_name}</td>
                      <td>
                        {p.registration_number} ({p.brand} {p.model})
                      </td>
                      <td>
                        <span className="badge badge-approved">{p.payment_method}</span>
                      </td>
                      <td style={{ fontWeight: 800, color: 'var(--success)' }}>
                        ₹{Number(p.amount_paid).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td>{p.payment_date}</td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {p.reference_note}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Generate / Update Invoice Modal (Admin) */}
      {genModalOpen && (
        <Modal
          title="Generate / Update Service Bill & GST Invoice"
          onClose={() => setGenModalOpen(false)}
          large
        >
          <form onSubmit={handleGenerateInvoice}>
            <div className="form-group">
              <label>Select Service Booking *</label>
              <select
                className="form-control"
                value={invoiceForm.booking_id}
                onChange={(e) => handleBookingSelect(e.target.value)}
                required
              >
                <option value="">-- Choose Booking --</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.booking_code} — {b.customer_name} | {b.registration_number} ({b.service_names}) [Est: ₹{b.estimated_cost}]
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Service Package Charges (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={invoiceForm.service_charges}
                  onChange={(e) =>
                    setInvoiceForm({ ...invoiceForm, service_charges: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Spare Parts Charges (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={invoiceForm.spare_parts_charges}
                  onChange={(e) =>
                    setInvoiceForm({ ...invoiceForm, spare_parts_charges: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="form-group">
              <label>Spare Parts Itemized Description</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. OEM Air Filter (Rs. 450), Synthetic Oil Filter (Rs. 350)"
                value={invoiceForm.spare_parts_details}
                onChange={(e) =>
                  setInvoiceForm({ ...invoiceForm, spare_parts_details: e.target.value })
                }
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Workshop Labor Charges (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={invoiceForm.labor_charges}
                  onChange={(e) =>
                    setInvoiceForm({ ...invoiceForm, labor_charges: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Discount Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={invoiceForm.discount_amount}
                  onChange={(e) =>
                    setInvoiceForm({ ...invoiceForm, discount_amount: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Tax / GST (%)</label>
                <input
                  type="number"
                  step="0.5"
                  className="form-control"
                  value={invoiceForm.tax_rate_percent}
                  onChange={(e) =>
                    setInvoiceForm({ ...invoiceForm, tax_rate_percent: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="form-group">
              <label>Advisor Notes / Next Service Recommendation</label>
              <input
                type="text"
                className="form-control"
                value={invoiceForm.notes}
                onChange={(e) => setInvoiceForm({ ...invoiceForm, notes: e.target.value })}
              />
            </div>

            <div
              style={{
                padding: '1rem',
                background: 'var(--bg-main)',
                borderRadius: 10,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '0.5rem'
              }}
            >
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Subtotal: ₹{previewSubtotal.toFixed(2)} + GST: ₹{previewTax.toFixed(2)}
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)' }}>
                  Calculated Total Bill: ₹{previewTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setGenModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Generate Invoice
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {/* Printable Invoice Preview Modal */}
      {selectedInvoice && (
        <InvoiceModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          onPayClick={(inv) => {
            setSelectedInvoice(null);
            setPayModalInvoice(inv);
            setPaymentMethod('UPI');
          }}
        />
      )}

      {/* Record Payment Modal (Supports Cash, UPI, Card) */}
      {payModalInvoice && (
        <Modal
          title={`Record Payment — ${payModalInvoice.invoice_number}`}
          onClose={() => setPayModalInvoice(null)}
        >
          <form onSubmit={handleProcessPayment}>
            <div
              style={{
                padding: '1rem',
                background: 'var(--bg-main)',
                borderRadius: 10,
                marginBottom: '1rem'
              }}
            >
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Customer: <strong>{payModalInvoice.customer_name}</strong> ({payModalInvoice.registration_number})
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--primary)', marginTop: 4 }}>
                Amount Payable: ₹{Number(payModalInvoice.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="form-group">
              <label>Select Payment Method *</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                {['UPI', 'Card', 'Cash'].map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`btn ${
                      paymentMethod === method ? 'btn-primary' : 'btn-secondary'
                    }`}
                    style={{ padding: '0.75rem' }}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Transaction Reference / Note</label>
              <input
                type="text"
                className="form-control"
                placeholder={
                  paymentMethod === 'UPI'
                    ? 'e.g. Google Pay / PhonePe UPI Ref ID'
                    : paymentMethod === 'Card'
                    ? 'e.g. Visa / Mastercard last 4 digits'
                    : 'e.g. Cash received at billing counter'
                }
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPayModalInvoice(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-success">
                <CheckCircle2 size={16} /> Confirm ₹{payModalInvoice.total_amount} Payment
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
