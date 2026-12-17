import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("teya_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export type Role =
  | "developer"
  | "secretary"
  | "treasurer"
  | "chairlady"
  | "deputy_chairlady"
  | "chairman"
  | "deputy_chairman"
  | "sports_culture"
  | "information"
  | "member"
  | "president"; // legacy DB compat

export interface UserOut {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  title?: string | null;
  email?: string | null;
  is_approved: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserOut;
}

export interface MemberOut {
  id: number;
  public_id: string;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  date_of_birth?: string | null;
  committee?: string | null;
  joined_at: string;
  is_active: boolean;
  username?: string | null;
}

export interface MemberLoginOut {
  username: string;
  password: string;
  member_id: number;
  member_name: string;
}

export interface EventOut {
  id: number;
  title: string;
  description?: string | null;
  starts_at: string;
  location?: string | null;
}

export interface AttendanceOut {
  id: number;
  event_id: number;
  member_id: number;
  checked_in_at: string;
  member: MemberOut;
}

export interface CommitteeOut {
  id: number;
  name: string;
  description?: string | null;
}

export type DocumentCategory =
  | "constitution"
  | "minutes"
  | "report"
  | "handover"
  | "letter"
  | "other";

export interface DocumentOut {
  id: number;
  title: string;
  category: DocumentCategory;
  description?: string | null;
  filename: string;
  uploaded_at: string;
  uploaded_by: UserOut;
  committee?: string | null;
}

export interface GalleryPhotoOut {
  id: number;
  caption?: string | null;
  filename: string;
  uploaded_at: string;
  uploaded_by: UserOut;
}

export interface MeetingMinutesOut {
  id: number;
  meeting_id: number;
  body: string | null;
  filename: string | null;
  recorded_by: UserOut;
  created_at: string;
  updated_at: string;
}

export interface MeetingOut {
  id: number;
  title: string;
  description?: string | null;
  starts_at: string;
  location?: string | null;
  meeting_link?: string | null;
  created_by: UserOut;
  created_at: string;
  minutes?: MeetingMinutesOut | null;
}

export type TransactionType = "income" | "expense";

export interface TransactionOut {
  id: number;
  type: TransactionType;
  category: string;
  amount: number;
  description?: string | null;
  occurred_on: string;
  recorded_by: UserOut;
  created_at: string;
}

export interface FinanceSummary {
  total_income: number;
  total_expense: number;
  balance: number;
}

export type ElectionStatus = "draft" | "open" | "closed";

export interface CandidateOut {
  id: number;
  name: string;
  bio?: string | null;
}

export interface ElectionOut {
  id: number;
  title: string;
  position: string;
  description?: string | null;
  status: ElectionStatus;
  candidates: CandidateOut[];
}

export interface CandidateResult {
  id: number;
  name: string;
  vote_count: number;
}

export interface ElectionResults {
  election_id: number;
  title: string;
  status: ElectionStatus;
  total_votes: number;
  results: CandidateResult[];
}

export interface AnnouncementOut {
  id: number;
  title: string;
  body: string;
  pinned: boolean;
  created_at: string;
  posted_by: UserOut;
}

export interface UserRoleUpdate {
  role: Role;
}

export interface LeadershipTermOut {
  id: number;
  term_year_start: number;
  term_year_end: number | null;
  position: string;
  full_name: string;
  notes: string | null;
  created_at: string;
  created_by: UserOut;
}

export interface DashboardSummary {
  member_count: number;
  upcoming_events: number;
  finance: FinanceSummary;
  active_elections: number;
  recent_announcements: AnnouncementOut[];
}
