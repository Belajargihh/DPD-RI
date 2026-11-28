'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export const EASE_EXECUTIVE = [0.22, 1, 0.36, 1] as const;

/**
 * Animasi langsung saat mount (untuk elemen above-the-fold / header halaman)
 * agar halaman langsung terasa hidup begitu pindah rute.
 */
export function MotionHero({
  children,
  delay = 0,
  y = 14,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.48, delay, ease: EASE_EXECUTIVE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animasi muncul halus saat masuk viewport (scroll reveal).
 */
export function MotionReveal({
  children,
  delay = 0,
  y = 16,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.52, delay, ease: EASE_EXECUTIVE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Container stagger untuk grid kartu atau daftar item.
 */
export function MotionStagger({
  children,
  className = '',
  staggerDelay = 0.06,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
  immediate?: boolean;
}) {
  return (
    <motion.div
      initial="hidden"
      {...(immediate
        ? { animate: 'visible' }
        : { whileInView: 'visible', viewport: { once: true, amount: 0.08 } })}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionStaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 16 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.48, ease: EASE_EXECUTIVE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
