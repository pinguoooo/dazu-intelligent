import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const Modal = ({ isOpen, onClose, title, children, width = '500px', maxWidth = '90vw' }) => {
    if (!isOpen) return null;

    const modalContent = (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.2)',
                backdropFilter: 'blur(12px) saturate(150%)',
                WebkitBackdropFilter: 'blur(12px) saturate(150%)',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'fadeIn 0.3s ease'
            }}
            onClick={onClose}
        >
            <div
                style={{
                    width: width,
                    maxWidth: maxWidth,
                    background: 'rgba(255, 255, 255, 0.85)',
                    backdropFilter: 'blur(25px)',
                    WebkitBackdropFilter: 'blur(25px)',
                    borderRadius: '32px',
                    border: '1px solid rgba(255, 255, 255, 0.9)',
                    padding: '36px',
                    maxHeight: '85vh',
                    overflowY: 'auto',
                    boxShadow: '0 30px 60px -12px rgba(0, 0, 0, 0.25)',
                    position: 'relative',
                    animation: 'modalEnter 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                onClick={e => e.stopPropagation()}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
                    <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>{title}</h2>
                    <div
                        onClick={onClose}
                        style={{
                            cursor: 'pointer',
                            padding: '10px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s',
                            background: 'rgba(0,0,0,0.02)',
                            color: '#64748b'
                        }}
                    >
                        <X size={20} />
                    </div>
                </div>
                {children}
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};

export default Modal;
