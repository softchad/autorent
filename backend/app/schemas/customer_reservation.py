from datetime import date, datetime

from pydantic import BaseModel, Field


# Grąžinama klientui apie JO rezervaciją - kaina paskaičiuota serveryje (dienu_skaicius * kaina_parai), ne priimta iš užklausos, kad klientas negalėtų pats sau nustatyti kainos.
class CustomerReservationOut(BaseModel):
    rezervacijos_id: int
    automobilio_id: int
    marke: str
    modelis: str
    rezervacijos_pradzia: date
    rezervacijos_pabaiga: date
    busena: str
    dienu_skaicius: int
    kaina_parai: float
    viso_kaina: float
    # Nauji laukai (svetainės rezervacijoms – tuščios reikšmės, todėl esamas svetainės kodas nepaveiktas).
    paemimo_valanda: int | None = None
    salygu_versija: str | None = None
    paslaugos: list["ReservationExtraOut"] = []
    # Etapas ir leidžiami veiksmai – iš reservation_lifecycle taisyklių lentelės.
    etapas: str = ""
    veiksmai: list[str] = []
    # Ką reikštų atšaukimas dabar; None – atšaukti negalima.
    atsaukimas: "CancellationPreviewOut | None" = None
    atsaukimo_tipas: str | None = None
    atsaukimo_mokestis: float | None = None


class ReservationExtraOut(BaseModel):
    kodas: str
    pavadinimas: str
    kaina_parai: float
    suma: float


# Programėlės patvirtinimo prašymas. Datos ir automobilis imami iš laikymo, klientas – iš tokeno.
class HoldConfirmRequest(BaseModel):
    paslaugos: list[str] = Field(default_factory=list, max_length=10)
    paemimo_valanda: int
    salygu_versija: str = Field(max_length=20)
    sutinku_su_salygomis: bool
    tiketina_kaina: float | None = Field(default=None, ge=0, le=100000000, allow_inf_nan=False)


class CancellationPreviewOut(BaseModel):
    model_config = {"from_attributes": True}

    lankstus: bool
    nemokamai: bool
    mokestis: float
    nemokamai_iki: datetime


# Klientas atsiunčia mokestį, kurį matė ekrane; jei tuo metu jis jau kitoks – atšaukimas nevykdomas.
class CancelRequest(BaseModel):
    tiketinas_mokestis: float = Field(ge=0, le=100000)


CustomerReservationOut.model_rebuild()
