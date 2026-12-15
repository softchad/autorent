# Sąskaitų formos - nėra InvoiceUpdate, nes sąskaitos NIEKADA nekeičiamos po sukūrimo (tik kuriamos arba trinamos, žr. endpoints/invoice.py).
from pydantic import BaseModel, Field
from datetime import date
from app.schemas.order import OrderSnapshot
from typing import List, Dict

class InvoiceBase(BaseModel):
    order_id: int
    total: float
    invoice_date: date

class InvoiceCreate(InvoiceBase):
    pradine_busena: OrderSnapshot | None = None
    total: float = Field(ge=0, le=99999999.99, allow_inf_nan=False)

class InvoiceSeller(BaseModel):
    pavadinimas: str
    imones_kodas: str
    adresas: str
    pvm: str
    telefonas: str
    el_pastas: str

class InvoiceLine(BaseModel):
    pavadinimas: str
    kiekis: int
    vienetas: str
    kaina: float
    suma: float

class InvoiceTerms(BaseModel):
    versija: str
    priimta: date

# Sąskaitos turinys, kuris išrašant įrašomas į Saskaitos.duomenys ir spausdinamas PDF.
class InvoiceDetails(BaseModel):
    serija: str
    pardavejas: InvoiceSeller
    automobilis: str
    valstybinis_numeris: str
    nuo: date
    iki: date
    eilutes: List[InvoiceLine]
    apmokejimas: str
    salygos: InvoiceTerms | None

# Papildo InvoiceBase kliento/užsakymo info (kliento_id, status, vardas/pavardė) - šie laukai FIZIŠKAI yra KITOSE lentelėse, surenkami per JOIN tiesiog endpoint'e (žr. endpoints/invoice.py), ne pačioje Saskaitos lentelėje.
class InvoiceOut(InvoiceBase):
    invoice_id: int
    order_id: int
    kliento_id: int
    total: float
    invoice_date: date
    status: str
    client_first_name: str
    client_last_name: str
    duomenys: InvoiceDetails
    links: List[Dict]
