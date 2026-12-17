import enum
import uuid
from datetime import datetime, date

from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Date, ForeignKey, Enum, Boolean, UniqueConstraint
)
from sqlalchemy.orm import relationship

from .database import Base


class Role(str, enum.Enum):
    developer = "developer"
    secretary = "secretary"
    treasurer = "treasurer"
    chairlady = "chairlady"
    deputy_chairlady = "deputy_chairlady"
    chairman = "chairman"
    deputy_chairman = "deputy_chairman"
    sports_culture = "sports_culture"
    information = "information"
    member = "member"
    # kept in enum for DB compat only, not used in new code:
    president = "president"
    deputy_president = "deputy_president"
    vice_chairman = "vice_chairman"


ADMIN_ROLES = (
    Role.developer,
    Role.secretary,
    Role.treasurer,
    Role.chairlady,
    Role.deputy_chairlady,
    Role.chairman,
    Role.deputy_chairman,
    Role.sports_culture,
    Role.information,
)


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False, default="TEYA")
    slug = Column(String, unique=True, nullable=False, default="teya")
    created_at = Column(DateTime, default=datetime.utcnow)

    users = relationship("User", back_populates="organization")
    members = relationship("Member", back_populates="organization")
    events = relationship("Event", back_populates="organization")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    username = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(Enum(Role), nullable=False, default=Role.member)
    title = Column(String, nullable=True)
    email = Column(String, nullable=True)
    is_approved = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    organization = relationship("Organization", back_populates="users")
    member_profile = relationship("Member", back_populates="user", uselist=False)


class Member(Base):
    __tablename__ = "members"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    public_id = Column(String, unique=True, nullable=False, default=lambda: uuid.uuid4().hex)
    full_name = Column(String, nullable=False)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    date_of_birth = Column(Date, nullable=True)
    committee = Column(String, nullable=True)
    joined_at = Column(Date, default=date.today)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    organization = relationship("Organization", back_populates="members")
    user = relationship("User", back_populates="member_profile")
    attendances = relationship("Attendance", back_populates="member", cascade="all, delete-orphan")

    @property
    def username(self):
        return self.user.username if self.user else None


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    starts_at = Column(DateTime, nullable=False)
    location = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    organization = relationship("Organization", back_populates="events")
    attendances = relationship("Attendance", back_populates="event")


class Attendance(Base):
    __tablename__ = "attendances"
    __table_args__ = (UniqueConstraint("event_id", "member_id", name="uq_event_member"),)

    id = Column(Integer, primary_key=True)
    event_id = Column(Integer, ForeignKey("events.id"), nullable=False)
    member_id = Column(Integer, ForeignKey("members.id"), nullable=False)
    checked_in_at = Column(DateTime, default=datetime.utcnow)

    event = relationship("Event", back_populates="attendances")
    member = relationship("Member", back_populates="attendances")


class Committee(Base):
    __tablename__ = "committees"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class DocumentCategory(str, enum.Enum):
    constitution = "constitution"
    minutes = "minutes"
    report = "report"
    handover = "handover"
    letter = "letter"
    other = "other"


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    title = Column(String, nullable=False)
    category = Column(Enum(DocumentCategory), nullable=False, default=DocumentCategory.other)
    description = Column(String, nullable=True)
    filename = Column(String, nullable=False)
    stored_path = Column(String, nullable=False)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    committee = Column(String, nullable=True)
    uploaded_by = relationship("User")


class GalleryPhoto(Base):
    __tablename__ = "gallery_photos"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    caption = Column(String, nullable=True)
    filename = Column(String, nullable=False)
    stored_path = Column(String, nullable=False)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    uploaded_by = relationship("User")


class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    starts_at = Column(DateTime, nullable=False)
    location = Column(String, nullable=True)
    meeting_link = Column(String, nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    created_by = relationship("User")
    minutes = relationship("MeetingMinutes", back_populates="meeting", uselist=False, cascade="all, delete-orphan")


class MeetingMinutes(Base):
    __tablename__ = "meeting_minutes"

    id = Column(Integer, primary_key=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id"), nullable=False, unique=True)
    body = Column(Text, nullable=True)
    filename = Column(String, nullable=True)
    stored_path = Column(String, nullable=True)
    recorded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    recorded_by = relationship("User")
    meeting = relationship("Meeting", back_populates="minutes")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True)
    member_id = Column(Integer, ForeignKey("members.id"), nullable=False, unique=True)
    stripe_customer_id = Column(String, nullable=True)
    stripe_subscription_id = Column(String, nullable=True)
    status = Column(String, nullable=False, default="inactive")
    current_period_end = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    member = relationship("Member")


class TransactionType(str, enum.Enum):
    income = "income"
    expense = "expense"


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    type = Column(Enum(TransactionType), nullable=False)
    category = Column(String, nullable=False)
    amount = Column(Integer, nullable=False)
    description = Column(String, nullable=True)
    occurred_on = Column(Date, default=date.today)
    recorded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    recorded_by = relationship("User")


class ElectionStatus(str, enum.Enum):
    draft = "draft"
    open = "open"
    closed = "closed"


class Election(Base):
    __tablename__ = "elections"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    title = Column(String, nullable=False)
    position = Column(String, nullable=False)
    description = Column(String, nullable=True)
    status = Column(Enum(ElectionStatus), nullable=False, default=ElectionStatus.draft)
    created_at = Column(DateTime, default=datetime.utcnow)

    candidates = relationship("Candidate", back_populates="election", cascade="all, delete-orphan")
    votes = relationship("Vote", back_populates="election", cascade="all, delete-orphan")


class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(Integer, primary_key=True)
    election_id = Column(Integer, ForeignKey("elections.id"), nullable=False)
    name = Column(String, nullable=False)
    bio = Column(String, nullable=True)

    election = relationship("Election", back_populates="candidates")
    votes = relationship("Vote", back_populates="candidate")


class Vote(Base):
    __tablename__ = "votes"
    __table_args__ = (UniqueConstraint("election_id", "voter_id", name="uq_election_voter"),)

    id = Column(Integer, primary_key=True)
    election_id = Column(Integer, ForeignKey("elections.id"), nullable=False)
    candidate_id = Column(Integer, ForeignKey("candidates.id"), nullable=False)
    voter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    cast_at = Column(DateTime, default=datetime.utcnow)

    election = relationship("Election", back_populates="votes")
    candidate = relationship("Candidate", back_populates="votes")


class Announcement(Base):
    __tablename__ = "announcements"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    title = Column(String, nullable=False)
    body = Column(String, nullable=False)
    pinned = Column(Boolean, default=False)
    posted_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    posted_by = relationship("User")


class LeadershipTerm(Base):
    __tablename__ = "leadership_terms"

    id = Column(Integer, primary_key=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    term_year_start = Column(Integer, nullable=False)
    term_year_end = Column(Integer, nullable=True)   # None = current/ongoing
    position = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    created_by = relationship("User")
