"""Care shop routes: catalog, Olostep availability check, consult request."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..db.engine import get_db
from ..services import shop

router = APIRouter(prefix="/api/shop", tags=["shop"])


class CheckIn(BaseModel):
    medicine_id: str


class ConsultItemIn(BaseModel):
    medicine_id: str
    qty: int = 1


class ConsultIn(BaseModel):
    items: list[ConsultItemIn]
    note: str = ""
    member_id: str = "m_rao"


@router.get("/catalog")
def get_catalog() -> dict:
    return shop.catalog()


@router.get("/credits")
def get_credits(db: Session = Depends(get_db)) -> dict:
    return shop.credits(db)


@router.post("/check")
def check_availability(payload: CheckIn, db: Session = Depends(get_db)) -> dict:
    out = shop.check(db, payload.medicine_id)
    db.commit()
    return out


@router.post("/consult")
def create_consult(payload: ConsultIn, db: Session = Depends(get_db)) -> dict:
    items = [{"medicine_id": i.medicine_id, "qty": i.qty} for i in payload.items]
    out = shop.create_consult(db, items, payload.note, payload.member_id)
    db.commit()
    return out
