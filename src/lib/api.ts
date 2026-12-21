import type {
  AdminAuthStatus,
  AdminDashboardSummary,
  CalendarEventItem,
  ComponentCatalogItem,
  CreativeWorkItem,
  ExpertiseItem,
  InquiryItem,
  MonthlyReviewItem,
  ProfileSettings,
  ProjectItem,
  PublicPortfolioPayload,
  ReferenceItem,
  ServiceItem,
  UploadedFileItem,
} from '../types.ts';

let memoryAdminToken: string | null = null;

export function setAdminToken(token: string | null) {
  memoryAdminToken = token;
}

export function getAdminToken(): string | null {
  return memoryAdminToken;
}

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error || `Request failed (${res.status})`);
    (err as Error & { fields?: Record<string, string>; status?: number }).fields = (
      data as { fields?: Record<string, string> }
    ).fields;
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return data as T;
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (memoryAdminToken) {
    headers.Authorization = `Bearer ${memoryAdminToken}`;
  }
  return headers;
}

export async function fetchPublicPortfolio(): Promise<PublicPortfolioPayload> {
  const res = await fetch('/api/public/portfolio');
  return handleJson<PublicPortfolioPayload>(res);
}

export async function submitInquiry(payload: {
  inquiryType: 'hire' | 'commission' | 'component';
  clientName: string;
  clientEmail: string;
  serviceCategory: string;
  projectDescription: string;
  budgetRange: string;
  desiredDeadline: string;
  referenceLinks: string;
}): Promise<{ confirmed: boolean; inquiry: { id: number; referenceCode: string; createdAt: string } }> {
  const res = await fetch('/api/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  const res = await fetch('/api/admin/auth/status');
  return handleJson<AdminAuthStatus>(res);
}

export async function claimAdminPin(pin: string): Promise<{ session: { token: string; label: string; expiresAt: string; authMethod: string } }> {
  const res = await fetch('/api/admin/auth/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  const data = await handleJson<{ session: { token: string; label: string; expiresAt: string; authMethod: string } }>(res);
  setAdminToken(data.session.token);
  return data;
}

export async function loginAdminPin(pin: string): Promise<{ session: { token: string; label: string; expiresAt: string; authMethod: string } }> {
  const res = await fetch('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  const data = await handleJson<{ session: { token: string; label: string; expiresAt: string; authMethod: string } }>(res);
  setAdminToken(data.session.token);
  return data;
}

export async function loginAdminGoogle(idToken: string): Promise<{ session: { token: string; label: string; expiresAt: string; authMethod: string } }> {
  const res = await fetch('/api/admin/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  const data = await handleJson<{ session: { token: string; label: string; expiresAt: string; authMethod: string } }>(res);
  setAdminToken(data.session.token);
  return data;
}

export async function logoutAdmin(): Promise<void> {
  try {
    if (memoryAdminToken) {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: authHeaders(),
      });
    }
  } finally {
    setAdminToken(null);
  }
}

export async function changeAdminPin(newPin: string): Promise<void> {
  const res = await fetch('/api/admin/auth/change-pin', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ newPin }),
  });
  await handleJson(res);
}

export interface AdminBootstrapPayload {
  summary: AdminDashboardSummary;
  profile: ProfileSettings;
  projects: ProjectItem[];
  expertise: ExpertiseItem[];
  creativeWorks: CreativeWorkItem[];
  services: ServiceItem[];
  components: ComponentCatalogItem[];
  calendarEvents: CalendarEventItem[];
  inquiries: InquiryItem[];
  references: ReferenceItem[];
  files: UploadedFileItem[];
  monthlyReviews: MonthlyReviewItem[];
}

export async function fetchAdminBootstrap(): Promise<AdminBootstrapPayload> {
  const res = await fetch('/api/admin/bootstrap', {
    headers: authHeaders(),
  });
  return handleJson<AdminBootstrapPayload>(res);
}

export async function adminPut<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  return handleJson<T>(res);
}

export async function adminPost<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  return handleJson<T>(res);
}

export async function adminPatch<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'PATCH',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  return handleJson<T>(res);
}

export async function adminDelete(url: string): Promise<void> {
  const res = await fetch(url, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await handleJson(res);
}

export async function uploadAdminFile(file: File, category = 'general'): Promise<{ file: UploadedFileItem }> {
  const form = new FormData();
  form.append('file', file);
  form.append('category', category);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: authHeaders(),
    body: form,
  });
  return handleJson<{ file: UploadedFileItem }>(res);
}
