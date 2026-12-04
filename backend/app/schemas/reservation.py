# Rezervacijų "formos" - ReservationCreate/ReservationUpdate apibrėžia, kokius laukus PRIIMAME, ReservationOut/ReservationSummary - kokius GRĄŽINAME.
from pydantic import BaseModel, StringConstraints, field_validator, model_validator
from datetime import date, datetime
from typing import List, Dict, Optional, Annotated

from app.schemas.customer_reservation import ReservationExtraOut

# Turi atitikti database/schema.sql ENUM reikšmes TIKSLIAI.
VALID_BUSENA = {"patvirtinta", "atšaukta", "laukia"}


class ReservationBase(BaseModel):
    kliento_id: int
    automobilio_id: int
    rezervacijos_pradzia: date
    rezervacijos_pabaiga: date
    busena: str

    # Leidžiamos tik tos būsenos, pagal kurias sistema sprendžia apie aktyvią nuomą ar rezervaciją.
    @field_validator("busena")
    @classmethod
    def validate_busena(cls, v: str) -> str:
        if v not in VALID_BUSENA:
            raise ValueError(f"Negalima būsena. Leistinos: {', '.join(VALID_BUSENA)}")
        return v

    # "model_validator" (ne field_validator) - nes čia reikia PALYGINTI DU laukus tarpusavyje (pradžią su pabaiga), ne patikrinti vieną atskirai.
    @model_validator(mode="after")
    def validate_dates(self) -> "ReservationBase":
        if self.rezervacijos_pabaiga and self.rezervacijos_pradzia:
            if self.rezervacijos_pabaiga <= self.rezervacijos_pradzia:
                raise ValueError("Pabaigos data turi būti vėlesnė nei pradžios data")
        return self


class ReservationCreate(ReservationBase):
    pass


# NEgali paveldėti ReservationBase - visi laukai čia pasirenkami (dalinis atnaujinimas). validate_dates iš ReservationBase ČIA NEPASIEKIAMA (dalinis atnaujinimas gali atsiųsti TIK VIENĄ datą) - TA PATI patikra atliekama RANKA endpoint'e (reservation.py update_reservation), kuris sujungia naujas reikšmes su esamomis PRIEŠ tikrinant.
class ReservationUpdate(BaseModel):
    kliento_id: Optional[int] = None
    automobilio_id: Optional[int] = None
    rezervacijos_pradzia: Optional[date] = None
    rezervacijos_pabaiga: Optional[date] = None
    busena: Optional[str] = None
    atsaukimo_priezastis: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)] | None = None

    # Leidžiamos tik tos būsenos, pagal kurias sistema sprendžia apie aktyvią nuomą ar rezervaciją.
    @field_validator("busena")
    @classmethod
    def validate_busena(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in VALID_BUSENA:
            raise ValueError(f"Negalima būsena. Leistinos: {', '.join(VALID_BUSENA)}")
        return v


class ReservationOut(ReservationBase):
    rezervacijos_id: int
    paemimo_valanda: int | None
    paslaugos: list[ReservationExtraOut]
    kaina_parai: float
    dienu_skaicius: int
    viso_kaina: float
    salygu_versija: str | None
    salygos_priimtos: datetime | None
    etapas: str
    atsaukimo_tipas: str | None
    atsaukta: datetime | None
    atsaukimo_priezastis: str | None
    atsaukimo_mokestis: float | None
    links: List[Dict]


# Skydelyje prie rezervacijos rodomi automobilio ir kliento vardai.
class ReservationSummary(ReservationOut):
    marke: str
    modelis: str
    vardas: str
    pavarde: str
