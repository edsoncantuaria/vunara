import type { Locale } from './i18n';

export interface Me { id: number; name: string; email: string; role: string; locale: Locale }
export interface Clinic { id: number; name: string; photo: string | null; phone: string | null; address: string | null }
export interface Staff { id: number; name: string; email: string; role: string }
export interface Tutor { id: number; name: string; email: string | null; phone: string | null; photo: string | null; pets_count: number }
export interface Vaccine { id: number; name: string; applied_at: string | null; next_due_at: string; reminded: boolean }
export interface Rx { id: number; content: string }
export interface RecordEntry { id: number; evolution: string; diagnosis: string | null; vet: string; at: string; prescriptions: Rx[] }
export interface Exam { id: number; name: string; url: string; at: string }
export interface Pet {
  id: number; name: string; species: string; breed: string | null; weight_kg: string | number | null;
  allergies: string | null; birth_date: string | null; photo: string | null;
  tutor: { id: number; name: string; phone: string | null; email: string | null };
  vaccines: Vaccine[]; records: RecordEntry[]; exams: Exam[];
}
export interface Appointment {
  id: number; pet_id: number; pet: string; photo: string | null; allergies: string | null;
  tutor: string; vet_id: number | null; vet: string | null;
  type: string; starts_at: string; duration_min: number; status: string; notes: string | null;
}
export interface Hospitalization {
  id: number; pet_id: number; pet: string; photo: string | null; tutor: string; kennel: string; reason: string;
  admitted_at: string; discharged_at: string | null; status: string;
}
export interface Product { id: number; name: string; sku: string | null; price_cents: number; stock: number; photo: string | null }
export interface Payment { id: number; amount_cents: number; method: string; at: string }
export interface Invoice {
  id: number; description: string; tutor: string | null; amount_cents: number; paid_cents: number;
  installments: number; status: string; provider: string | null; pix_payload: string | null;
  at: string; payments: Payment[];
}
export interface VaccineDue { id: number; pet_id: number; pet: string; tutor: string; name: string; next_due_at: string; reminded: boolean }
export interface PaymentConfig { provider: string; configured: boolean }

export interface PanelProps {
  me: Me; clinic: Clinic; staff: Staff[]; tutors: Tutor[]; pets: Pet[];
  appointments: Appointment[]; hospitalizations: Hospitalization[]; products: Product[];
  invoices: Invoice[]; vaccinesDue: VaccineDue[];
  paymentConfig: PaymentConfig;
  flash: { status: string | null; checkout_url: string | null };
  errors: Record<string, string>;
}
