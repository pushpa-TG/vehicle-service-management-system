import React from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, onClose, children, footer, large = false }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal-box ${large ? 'modal-lg' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header no-print">
          <h3>{title}</h3>
          <button className="btn btn-secondary btn-sm" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer no-print">{footer}</div>}
      </div>
    </div>
  );
}
