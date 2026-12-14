from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from .. import schemas
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import Election, Candidate, Vote, ElectionStatus, User, Role

router = APIRouter(prefix="/elections", tags=["elections"])


def _get_election(db: Session, election_id: int, organization_id: int) -> Election:
    election = (
        db.query(Election)
        .options(joinedload(Election.candidates))
        .filter(Election.id == election_id, Election.organization_id == organization_id)
        .first()
    )
    if not election:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Election not found")
    return election


@router.post("", response_model=schemas.ElectionOut)
def create_election(
    payload: schemas.ElectionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    data = payload.model_dump()
    candidates_data = data.pop("candidates")
    election = Election(organization_id=user.organization_id, **data)
    election.candidates = [Candidate(**c) for c in candidates_data]
    db.add(election)
    db.commit()
    db.refresh(election)
    return election


@router.get("", response_model=list[schemas.ElectionOut])
def list_elections(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Election)
        .options(joinedload(Election.candidates))
        .filter(Election.organization_id == user.organization_id)
        .order_by(Election.created_at.desc())
        .all()
    )


@router.post("/{election_id}/open", response_model=schemas.ElectionOut)
def open_election(
    election_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    election = _get_election(db, election_id, user.organization_id)
    election.status = ElectionStatus.open
    db.commit()
    db.refresh(election)
    return election


@router.post("/{election_id}/close", response_model=schemas.ElectionOut)
def close_election(
    election_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    election = _get_election(db, election_id, user.organization_id)
    election.status = ElectionStatus.closed
    db.commit()
    db.refresh(election)
    return election


@router.post("/{election_id}/vote")
def cast_vote(
    election_id: int,
    payload: schemas.VoteCast,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    election = _get_election(db, election_id, user.organization_id)
    if election.status != ElectionStatus.open:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Voting is not open for this election")

    candidate_ids = {c.id for c in election.candidates}
    if payload.candidate_id not in candidate_ids:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Invalid candidate for this election")

    vote = Vote(election_id=election_id, candidate_id=payload.candidate_id, voter_id=user.id)
    db.add(vote)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="You have already voted in this election")

    return {"ok": True}


@router.get("/{election_id}/results", response_model=schemas.ElectionResults)
def election_results(election_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    election = _get_election(db, election_id, user.organization_id)

    if election.status != ElectionStatus.closed and user.role not in (Role.president, Role.secretary, Role.developer):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Results are visible once the election closes")

    votes = db.query(Vote).filter(Vote.election_id == election_id).all()
    tally = {c.id: 0 for c in election.candidates}
    for v in votes:
        tally[v.candidate_id] = tally.get(v.candidate_id, 0) + 1

    results = [
        schemas.CandidateResult(id=c.id, name=c.name, vote_count=tally.get(c.id, 0))
        for c in election.candidates
    ]
    results.sort(key=lambda r: r.vote_count, reverse=True)

    return schemas.ElectionResults(
        election_id=election.id,
        title=election.title,
        status=election.status,
        total_votes=len(votes),
        results=results,
    )
