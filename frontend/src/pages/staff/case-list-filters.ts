export interface StaffCaseFilters {
  lawyer_id: string;
  insurance_id: string;
  stage_id: string;
  client_phone: string;
  start_date: string;
  end_date: string;
}

export const EMPTY_STAFF_CASE_FILTERS: StaffCaseFilters = {
  lawyer_id: '',
  insurance_id: '',
  stage_id: '',
  client_phone: '',
  start_date: '',
  end_date: '',
};

export function buildCasesListQuery(args: {
  page: number;
  limit: number;
  tab: number;
  filters: StaffCaseFilters;
  search: string;
}): string {
  const { page, limit, tab, filters, search } = args;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (tab > 0) {
    params.append('status_id', String(tab));
  }
  if (filters.lawyer_id) {
    params.append('lawyer_id', filters.lawyer_id);
  }
  if (filters.insurance_id) {
    params.append('insurance_id', filters.insurance_id);
  }
  if (filters.stage_id) {
    params.append('stage_id', filters.stage_id);
  }
  if (filters.client_phone.trim()) {
    params.append('client_phone', filters.client_phone.trim());
  }
  if (filters.start_date) {
    params.append('start_date', filters.start_date);
  }
  if (filters.end_date) {
    params.append('end_date', filters.end_date);
  }
  if (search.trim()) {
    params.append('q', search.trim());
  }

  return params.toString();
}
