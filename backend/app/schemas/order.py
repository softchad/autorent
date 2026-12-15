# Užsakymų "formos" - OrderCreate/OrderUpdate apibrėžia, kokius laukus PRIIMAME, OrderOut - kokius GRĄŽINAME.
from pydantic import BaseModel, Field, ConfigDict, field_validator, model_validator
from datetime import date
from typing import List, Dict, Optional

# Turi atitikti database/schema.sql ENUM reikšmes TIKSLIAI.
VALID_BUSENA = {"laukiama", "patvirtinta", "vykdoma", "užbaigta", "atšaukta"}


class OrderFields(BaseModel):
    kliento_id: int
    automobilio_id: int
    darbuotojo_id: int
    nuomos_data: date
    grazinimo_data: date
    paemimo_vietos_id: int
    grazinimo_vietos_id: int
    uzsakymo_busena: str

    # Leidžiamos tik tos būsenos, pagal kurias sistema sprendžia apie aktyvią nuomą ar rezervaciją.
    @field_validator("uzsakymo_busena")
    @classmethod
    def validate_busena(cls, v: str) -> str:
        if v not in VALID_BUSENA:
            raise ValueError(f"Negalima būsena. Leistinos: {', '.join(VALID_BUSENA)}")
        return v

    @field_validator("bendra_kaina", check_fields=False)
    @classmethod
    def validate_kaina(cls, v: float | None) -> float | None:
        if v is not None and v < 0:
            raise ValueError("Bendra kaina negali būti neigiama")
        return v

    # "model_validator" (ne field_validator) - nes čia reikia PALYGINTI DU laukus tarpusavyje (grazinimo_data su nuomos_data), ne patikrinti vieną atskirai.
    @model_validator(mode="after")
    def validate_dates(self) -> "OrderFields":
        if self.grazinimo_data and self.nuomos_data:
            if self.grazinimo_data < self.nuomos_data:
                raise ValueError("Grąžinimo data negali būti ankstesnė nei nuomos data")
        return self


class OrderBase(OrderFields):
    bendra_kaina: float
    turi_papildomas_paslaugas: bool


class OrderCreate(OrderFields):
    model_config = ConfigDict(extra="forbid")

    rezervacijos_id: Optional[int] = None
    bendra_kaina: float | None = Field(default=None, le=99999999.99, allow_inf_nan=False)
    turi_papildomas_paslaugas: bool | None = None

    @model_validator(mode="after")
    def validate_direct_order_price(self) -> "OrderCreate":
        if self.rezervacijos_id is None and (self.bendra_kaina is None or self.turi_papildomas_paslaugas is None):
            raise ValueError("Kuriant užsakymą be rezervacijos reikia sumos ir papildomų paslaugų požymio.")
        return self


# NEgali paveldėti OrderBase - leidžia keisti TIK 3 laukus (žr. order.py endpoint'o komentarą, kodėl klientas/automobilis/kaina nekeičiami per PUT). validate_dates iš OrderBase ČIA NEPASIEKIAMA (nuomos_data nėra šios schemos lauko dalis) - tad TA PATI patikra atliekama RANKA endpoint'e (order.py), prieš priskiriant naują grazinimo_data.
class OrderSnapshot(BaseModel):
    grazinimo_data: date
    uzsakymo_busena: str
    bendra_kaina: float
    turi_papildomas_paslaugas: bool

    def matches(self, order) -> bool:
        return self == OrderSnapshot.model_validate(order, from_attributes=True)


class OrderUpdate(BaseModel):
    pradine_busena: OrderSnapshot | None = None
    uzsakymo_busena: Optional[str] = None
    grazinimo_data: Optional[date] = None
    turi_papildomas_paslaugas: Optional[bool] = None

    # Leidžiamos tik tos būsenos, pagal kurias sistema sprendžia apie aktyvią nuomą ar rezervaciją.
    @field_validator("uzsakymo_busena")
    @classmethod
    def validate_busena(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in VALID_BUSENA:
            raise ValueError(f"Negalima būsena. Leistinos: {', '.join(VALID_BUSENA)}")
        return v


class OrderOut(OrderBase):
    uzsakymo_id: int
    kliento_id: int
    automobilio_id: int
    links: List[Dict]
