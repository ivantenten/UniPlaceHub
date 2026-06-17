import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { FirestoreTimestamp } from "../types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function calculateSRS(scores: { technical: number, communication: number, behavioral: number, certifications: number }) {
  return Math.round((scores.technical * 0.3) + (scores.communication * 0.3) + (scores.behavioral * 0.2) + (scores.certifications * 0.2));
}

// Firestore returns a Timestamp object (with .toDate()) for serverTimestamp()
// fields, except for a brief moment right after a local write before the
// server has acknowledged it, when it's null. Handle both gracefully.
export function formatTimestamp(value: FirestoreTimestamp | number | null | undefined): string {
  if (!value) return 'Just now';
  if (typeof value === 'number') return new Date(value).toLocaleDateString();
  if (typeof value.toDate === 'function') return value.toDate().toLocaleDateString();
  return 'Just now';
}
