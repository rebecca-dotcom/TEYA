from datetime import datetime, date
from typing import Optional

from pydantic import BaseModel, EmailStr

from .models import Role, DocumentCategory, TransactionType, ElectionStatus


class UserCreate(BaseModel):
    username: str
    password: str
    full_name: str
    email: str


class UserRoleUpdate(BaseModel):
    role: Role


class UserTitleUpdate(BaseModel):
    title: Optional[str] = None


class UserOut(BaseModel):
    id: int
    username: str
    full_name: str
    role: Role
    title: Optional[str] = None
    email: Optional[str] = None
    is_approved: bool = True

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class LoginRequest(BaseModel):
    username: str
    password: str


class MemberLoginOut(BaseModel):
    username: str
    password: str
    member_id: int
    member_name: str


class MemberCreate(BaseModel):
    full_name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    committee: Optional[str] = None


class MemberOut(BaseModel):
    id: int
    public_id: str
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    committee: Optional[str] = None
    joined_at: date
    is_active: bool
    username: Optional[str] = None

    class Config:
        from_attributes = True


class EventCreate(BaseModel):
    title: str
    description: Optional[str] = None
    starts_at: datetime
    location: Optional[str] = None


class EventOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    starts_at: datetime
    location: Optional[str] = None

    class Config:
        from_attributes = True


class CheckInRequest(BaseModel):
    public_id: str


class AttendanceOut(BaseModel):
    id: int
    event_id: int
    member_id: int
    checked_in_at: datetime
    member: MemberOut

    class Config:
        from_attributes = True


class CommitteeCreate(BaseModel):
    name: str
    description: Optional[str] = None


class CommitteeOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None

    class Config:
        from_attributes = True


class DocumentOut(BaseModel):
    id: int
    title: str
    category: DocumentCategory
    description: Optional[str] = None
    filename: str
    uploaded_at: datetime
    uploaded_by: UserOut
    committee: Optional[str] = None

    class Config:
        from_attributes = True


class GalleryPhotoOut(BaseModel):
    id: int
    caption: Optional[str] = None
    filename: str
    uploaded_at: datetime
    uploaded_by: UserOut

    class Config:
        from_attributes = True


class MeetingCreate(BaseModel):
    title: str
    description: Optional[str] = None
    starts_at: datetime
    location: Optional[str] = None
    meeting_link: Optional[str] = None


class MeetingMinutesOut(BaseModel):
    id: int
    meeting_id: int
    body: Optional[str] = None
    filename: Optional[str] = None
    recorded_by: UserOut
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MeetingOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    starts_at: datetime
    location: Optional[str] = None
    meeting_link: Optional[str] = None
    created_by: UserOut
    created_at: datetime
    minutes: Optional[MeetingMinutesOut] = None

    class Config:
        from_attributes = True


class SubscriptionOut(BaseModel):
    status: str
    current_period_end: Optional[datetime] = None
    stripe_subscription_id: Optional[str] = None

    class Config:
        from_attributes = True


class TransactionCreate(BaseModel):
    type: TransactionType
    category: str
    amount: int
    description: Optional[str] = None
    occurred_on: Optional[date] = None


class TransactionOut(BaseModel):
    id: int
    type: TransactionType
    category: str
    amount: int
    description: Optional[str] = None
    occurred_on: date
    recorded_by: UserOut
    created_at: datetime

    class Config:
        from_attributes = True


class FinanceSummary(BaseModel):
    total_income: int
    total_expense: int
    balance: int


class CandidateCreate(BaseModel):
    name: str
    bio: Optional[str] = None


class CandidateOut(BaseModel):
    id: int
    name: str
    bio: Optional[str] = None

    class Config:
        from_attributes = True


class CandidateResult(BaseModel):
    id: int
    name: str
    vote_count: int


class ElectionCreate(BaseModel):
    title: str
    position: str
    description: Optional[str] = None
    candidates: list[CandidateCreate] = []


class ElectionOut(BaseModel):
    id: int
    title: str
    position: str
    description: Optional[str] = None
    status: ElectionStatus
    candidates: list[CandidateOut] = []

    class Config:
        from_attributes = True


class ElectionResults(BaseModel):
    election_id: int
    title: str
    status: ElectionStatus
    total_votes: int
    results: list[CandidateResult]


class VoteCast(BaseModel):
    candidate_id: int


class AnnouncementCreate(BaseModel):
    title: str
    body: str
    pinned: bool = False


class AnnouncementOut(BaseModel):
    id: int
    title: str
    body: str
    pinned: bool
    created_at: datetime
    posted_by: UserOut

    class Config:
        from_attributes = True


class DashboardSummary(BaseModel):
    member_count: int
    upcoming_events: int
    finance: FinanceSummary
    active_elections: int
    recent_announcements: list[AnnouncementOut]


class LeadershipTermCreate(BaseModel):
    term_year_start: int
    term_year_end: Optional[int] = None
    position: str
    full_name: str
    notes: Optional[str] = None


class LeadershipTermOut(BaseModel):
    id: int
    term_year_start: int
    term_year_end: Optional[int] = None
    position: str
    full_name: str
    notes: Optional[str] = None
    created_at: datetime
    created_by: UserOut

    class Config:
        from_attributes = True
