import React from 'react';
import { Printer, CheckCircle2, Wrench } from 'lucide-react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';

export default function InvoiceModal({ invoice, onClose, onPayClick }) {
  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      title={`Tax Invoice — ${invoice.invoice_number}`}
      onClose={onClose}
      large
      footer={
        <>
          <button className="btn btn-secondary" onClick={handlePrint} type="button">
            <Printer size={16} /> Print / Save PDF
          </button>
          {invoice.payment_status !== 'Paid' && onPayClick && (
            <button
              className="btn btn-primary"
              onClick={() => onPayClick(invoice)}
              type="button"
            >
              <CheckCircle2 size={16} /> Pay Now (₹{Number(invoice.total_amount).toLocaleString('en-IN')})
            </button>
          )}
          <button className="btn btn-secondary" onClick={onClose} type="button">
            Close
          </button>
        </>
      }
    >
      <div style={{ padding: '0.25rem' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            borderBottom: '2px solid var(--border-color)',
            paddingBottom: '1.1rem',
            marginBottom: '1.1rem',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div className="brand-logo" style={{ width: 36, height: 36 }}>
                <Wrench size={18} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>AutoCare Pro Service Center</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Plot 42, Industrial Estate, Authorized Multi-Brand Workshop • GSTIN: 27AABCA9081F1Z5
                </p>
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)' }}>
              {invoice.invoice_number}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              Issued Date: <strong>{invoice.issued_date}</strong>
            </div>
            <div style={{ marginTop: 6 }}>
              <StatusBadge status={invoice.payment_status} />
            </div>
          </div>
        </div>

        {/* Customer & Vehicle Info */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1rem',
            marginBottom: '1.25rem',
            background: 'var(--bg-main)',
            padding: '1rem',
            borderRadius: '10px'
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Billed To (Customer)
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginTop: 4 }}>
              {invoice.customer_name} ({invoice.customer_code})
            </div>
            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Phone: {invoice.customer_phone} • {invoice.customer_email}
            </div>
            {invoice.customer_address && (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {invoice.customer_address}, {invoice.customer_city}
              </div>
            )}
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Vehicle & Booking Details
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginTop: 4 }}>
              {invoice.registration_number} — {invoice.brand} {invoice.model}
            </div>
            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Booking Ref: <strong>{invoice.booking_code}</strong> • Service Date: {invoice.service_date}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Assigned Mechanic: {invoice.mechanic_name || 'Workshop Team'}
            </div>
          </div>
        </div>

        {/* Itemized Services Table */}
        <table className="data-table" style={{ marginBottom: '1.2rem', border: '1px solid var(--border-color)' }}>
          <thead>
            <tr>
              <th>Description</th>
              <th>Category / Details</th>
              <th style={{ textAlign: 'right' }}>Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {invoice.services && invoice.services.length > 0 ? (
              invoice.services.map((srv, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: 600 }}>{srv.service_name}</td>
                  <td>{srv.notes || srv.service_code}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                    ₹{Number(srv.service_price).toFixed(2)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td style={{ fontWeight: 600 }}>Vehicle Servicing Charges</td>
                <td>Standard Service Package</td>
                <td style={{ textAlign: 'right', fontWeight: 600 }}>
                  ₹{Number(invoice.service_charges).toFixed(2)}
                </td>
              </tr>
            )}
            {Number(invoice.spare_parts_charges) > 0 && (
              <tr>
                <td style={{ fontWeight: 600 }}>Spare Parts & Consumables</td>
                <td>{invoice.spare_parts_details || 'OEM Replacement Parts'}</td>
                <td style={{ textAlign: 'right', fontWeight: 600 }}>
                  ₹{Number(invoice.spare_parts_charges).toFixed(2)}
                </td>
              </tr>
            )}
            {Number(invoice.labor_charges) > 0 && (
              <tr>
                <td style={{ fontWeight: 600 }}>Workshop Labor Charges</td>
                <td>Technician Diagnosis & Fitting</td>
                <td style={{ textAlign: 'right', fontWeight: 600 }}>
                  ₹{Number(invoice.labor_charges).toFixed(2)}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Totals Summary */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div style={{ flex: 1, minWidth: 240 }}>
            {invoice.notes && (
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                <strong>Advisor Notes:</strong> {invoice.notes}
              </div>
            )}
            {invoice.payments && invoice.payments.length > 0 && (
              <div
                style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  background: 'var(--success-bg)',
                  fontSize: '0.82rem'
                }}
              >
                <strong>Payment Confirmed:</strong> {invoice.payments[0].transaction_code} via{' '}
                <strong>{invoice.payments[0].payment_method}</strong> on {invoice.payments[0].payment_date}
                {invoice.payments[0].reference_note ? ` (${invoice.payments[0].reference_note})` : ''}
              </div>
            )}
          </div>

          <div style={{ width: 290, background: 'var(--bg-main)', padding: '1rem', borderRadius: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 6 }}>
              <span>Service Charges:</span>
              <span>₹{Number(invoice.service_charges).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 6 }}>
              <span>Spare Parts Charges:</span>
              <span>₹{Number(invoice.spare_parts_charges).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 6 }}>
              <span>Labor Charges:</span>
              <span>₹{Number(invoice.labor_charges).toFixed(2)}</span>
            </div>
            {Number(invoice.discount_amount) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 6, color: 'var(--success)' }}>
                <span>Discount:</span>
                <span>- ₹{Number(invoice.discount_amount).toFixed(2)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 8 }}>
              <span>GST / Tax (9%):</span>
              <span>₹{Number(invoice.tax_amount).toFixed(2)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '1.08rem',
                fontWeight: 800,
                borderTop: '1px solid var(--border-color)',
                paddingTop: 8,
                color: 'var(--primary)'
              }}
            >
              <span>Grand Total:</span>
              <span>₹{Number(invoice.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
