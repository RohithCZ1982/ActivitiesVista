export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'staff' | 'instructor';
}

export interface CourseType {
  id: number;
  name: string;
  description: string | null;
  category: 'kids' | 'adults' | 'both';
  age_min: number | null;
  age_max: number | null;
  duration_hours: number | null;
  duration_weeks: number | null;
  default_fee: number;
  materials_required: string | null;
  success_threshold_fill_rate: number | null;
  success_threshold_revenue: number | null;
  is_active: number;
  created_at: string;
}

export interface Batch {
  id: number;
  course_type_id: number;
  batch_name: string;
  batch_code: string | null;
  start_date: string;
  end_date: string;
  time_slots: string;
  max_capacity: number;
  instructor_id: number | null;
  venue: string | null;
  actual_fee: number;
  status: 'draft' | 'open' | 'in_progress' | 'completed' | 'cancelled';
  course_name?: string;
  category?: string;
  age_min?: number;
  age_max?: number;
  instructor_name?: string | null;
  enrolled?: number;
  seats_available?: number;
  fill_rate?: number;
  actual_revenue?: number;
  projected_revenue?: number;
  revenue_achievement?: number;
  ct_threshold_fill?: number | null;
  ct_threshold_revenue?: number | null;
}

export interface Student {
  id: number;
  name: string;
  age: number;
  guardian_name: string | null;
  phone: string;
  email: string | null;
}

export interface Registration {
  id: number;
  registration_id: string;
  batch_id: number;
  student_id: number;
  registration_date: string;
  status: 'active' | 'cancelled' | 'completed';
  seats_booked: number;
  is_offline: number;
  notes: string | null;
  student_name?: string;
  age?: number;
  phone?: string;
  email?: string;
  guardian_name?: string | null;
  batch_name?: string;
  actual_fee?: number;
  course_name?: string;
  amount_paid?: number;
  balance_due?: number;
  payments?: Payment[];
}

export interface Payment {
  id: number;
  registration_id: number;
  amount: number;
  mode: 'cash' | 'upi' | 'card' | 'other';
  payment_type: 'full' | 'partial' | 'refund';
  payment_date: string;
  transaction_reference: string | null;
  notes: string | null;
  student_name?: string;
  batch_name?: string;
  course_name?: string;
  reg_ref?: string;
}

export type SuccessStatus = 'success' | 'marginal' | 'failure';

export interface BatchPerformance extends Batch {
  fill_rate: number;
  revenue_achievement: number;
  actual_revenue: number;
  projected_revenue: number;
  variance_amount: number;
  variance_pct: number;
  success_status: SuccessStatus;
  enrolled: number;
  instructor_name: string;
}

export interface AppConfig {
  success_threshold_fill_rate: string;
  success_threshold_revenue: string;
  marginal_threshold: string;
  low_enrollment_alert_days: string;
  low_enrollment_threshold: string;
  currency: string;
  business_name: string;
}
