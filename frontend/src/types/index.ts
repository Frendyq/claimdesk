export type AppStatus = 'new' | 'reviewing' | 'accepted' | 'rejected';

export interface Application {
  application_id: number;
  full_name: string;
  phone: string;
  description: string;
  status: AppStatus;
  reviewed_by?: number;
  case_id?: number;
  created_at: string;
  updated_at: string;
}

export interface ApplicationList { data: Application[]; total: number; }

export interface Case {
  case_id: number;
  case_number?: string;
  service_percentage?: number;
  district?: string;
  case_type?: string;
  accident_location?: string;
  accident_datetime?: string;
  client_id?: number;
  case_status_id: number;
  lawyer_employee_id?: number;
  office_id?: number;
  office_name?: string;
  insurance_company_id?: number;
  gai_info?: string;
  general_info?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface CaseList { data: Case[]; total: number; }

export interface Stage { stage_id: number; sort_order: number; name: string; code: string; }

export interface StageUpdate {
  update_id: number; case_id: number; stage_id: number;
  stage_name?: string; event_date?: string; note?: string;
  created_by?: number; created_at: string;
}

export interface CaseDocument {
  id: number;              
  entity_type: string;
  entity_id: number;
  doc_type?: string;
  original_filename: string; 
  size_bytes: number;       
  download_url?: string;     
  uploaded_by?: number;
  uploaded_client_id?: number;
  uploader_type?: 'staff' | 'client';
  uploaded_by_name?: string;
  created_at: string;
}

export interface Profile {
  employee_id: number;
  keycloak_user_id: string;
  full_name: string;
  role: string;
  office_id?: number;
  email?: string;
  last_login_at?: string;
}

export interface LogEntry {
  log_id: number;
  case_id: number;
  employee_id: number;
  employee_name: string; // Имя того, кто совершил действие
  action: string;        // Код действия (DOC_UPLOAD, STATUS_CHANGE и т.д.)
  details: {             // Те самые "Было -> Стало"
    old?: string | number;
    new?: string | number;
    info?: string;
  } | null;
  created_at: string;
}
