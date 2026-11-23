const InvoiceModel = require('../models/invoiceModel');

const BillingController = {
  async getAllInvoices(req, res, next) {
    try {
      const { paymentStatus, search } = req.query;
      const customerId = req.user.role === 'customer' ? req.user.customer_id : null;

      const invoices = await InvoiceModel.getAll({
        customerId,
        paymentStatus: paymentStatus || '',
        search: search || ''
      });

      res.json({ success: true, invoices });
    } catch (error) {
      next(error);
    }
  },

  async getInvoiceById(req, res, next) {
    try {
      const invoice = await InvoiceModel.getById(req.params.id);
      if (!invoice) {
        return res.status(404).json({ success: false, message: 'Invoice not found.' });
      }
      if (req.user.role === 'customer' && invoice.customer_id !== req.user.customer_id) {
        return res.status(403).json({
          success: false,
          message: 'You can only view your own invoices.'
        });
      }
      res.json({ success: true, invoice });
    } catch (error) {
      next(error);
    }
  },

  async generateInvoice(req, res, next) {
    try {
      const {
        booking_id,
        service_charges,
        spare_parts_details,
        spare_parts_charges,
        labor_charges,
        discount_amount,
        tax_rate_percent,
        notes
      } = req.body;

      const invoice = await InvoiceModel.createOrUpdateInvoice({
        booking_id: Number(booking_id),
        service_charges,
        spare_parts_details,
        spare_parts_charges,
        labor_charges,
        discount_amount,
        tax_rate_percent: tax_rate_percent !== undefined ? tax_rate_percent : 9,
        notes
      });

      res.status(201).json({
        success: true,
        message: `Invoice ${invoice.invoice_number} generated successfully.`,
        invoice
      });
    } catch (error) {
      next(error);
    }
  },

  async processPayment(req, res, next) {
    try {
      const { id } = req.params;
      const { payment_method, reference_note } = req.body;

      const existing = await InvoiceModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Invoice not found.' });
      }
      if (req.user.role === 'customer' && existing.customer_id !== req.user.customer_id) {
        return res.status(403).json({
          success: false,
          message: 'You can only pay your own invoices.'
        });
      }
      if (existing.payment_status === 'Paid') {
        return res.status(400).json({
          success: false,
          message: 'This invoice has already been paid.'
        });
      }

      const updatedInvoice = await InvoiceModel.recordPayment({
        invoice_id: Number(id),
        payment_method: payment_method || 'UPI',
        reference_note
      });

      res.json({
        success: true,
        message: `Payment of ₹${updatedInvoice.total_amount} via ${payment_method || 'UPI'} recorded successfully!`,
        invoice: updatedInvoice
      });
    } catch (error) {
      next(error);
    }
  },

  async getAllPayments(req, res, next) {
    try {
      const customerId = req.user.role === 'customer' ? req.user.customer_id : null;
      const payments = await InvoiceModel.getAllPayments({ customerId });
      res.json({ success: true, payments });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = BillingController;
