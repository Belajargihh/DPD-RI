'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import { AspirationForm } from '@/components/aspirations/AspirationForm';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';

interface AspirationModalContextValue {
  isOpen: boolean;
  openAspirationModal: () => void;
  closeAspirationModal: () => void;
}

const AspirationModalContext = createContext<AspirationModalContextValue>({
  isOpen: false,
  openAspirationModal: () => {},
  closeAspirationModal: () => {},
});

export function useAspirationModal() {
  return useContext(AspirationModalContext);
}

export function AspirationModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openAspirationModal = useCallback(() => setIsOpen(true), []);
  const closeAspirationModal = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return (
    <AspirationModalContext.Provider
      value={{ isOpen, openAspirationModal, closeAspirationModal }}
    >
      {children}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeAspirationModal}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aspiration-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.26, ease: EASE_EXECUTIVE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[90svh] bg-white rounded-2xl shadow-elevated flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="bg-navy text-white px-6 py-5 sm:px-7 sm:py-6 flex items-start justify-between gap-4 shrink-0">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#E6CAA8]">
                    <span className="w-5 h-[1.5px] bg-[#D9B182]" />
                    <span>Layanan Aspirasi Digital 24/7</span>
                  </div>
                  <h2
                    id="aspiration-modal-title"
                    className="text-lg sm:text-xl font-extrabold tracking-tight text-white"
                  >
                    Sampaikan Aspirasi Masyarakat
                  </h2>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    Kirim usulan pembangunan, aduan kebijakan, atau permohonan audiensi ke Kantor
                    DPD RI Papua Barat Daya.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeAspirationModal}
                  aria-label="Tutup panel aspirasi"
                  className="p-2 rounded-lg bg-navy-dark hover:bg-navy-light text-stone-200 hover:text-white transition-colors shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <div className="p-6 sm:p-7 overflow-y-auto flex-1">
                <AspirationForm embedded onClose={closeAspirationModal} />
              </div>

              {/* Subtle Privacy Footer */}
              <div className="px-6 py-3 bg-surface-muted border-t border-surface-border flex items-center gap-2 text-[11px] text-ink-muted shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-gold-dark shrink-0" strokeWidth={1.75} />
                <span>
                  Identitas pribadi pelapor dijaga kerahasiaannya oleh Sekretariat Kantor Perwakilan
                  DPD RI Provinsi Papua Barat Daya.
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AspirationModalContext.Provider>
  );
}
