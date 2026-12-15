# Sąskaitų CRUD endpointai - sąskaita visada susieta su VIENU konkrečiu užsakymu (1:1), ne keliais.
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError  # klaida, kurią duomenų bazė meta, kai pažeidžiamas UNIQUE apribojimas (žr. create_invoice žemiau)
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api.deps import get_db
from app.schemas.invoice import InvoiceCreate, InvoiceOut
from app.models.order import Order
from app.models import client as klientas_model
from app.models.invoice import Invoice
from app.api.deps import get_current_user
from app.api.permissions import require_perm, Perm
from app.services import invoice_service

router = APIRouter(
    prefix="/invoices",
    tags=["Invoices"],
    dependencies=[Depends(get_current_user)]
)

# "get" lambda - leidžia priimti IR dict'ą (get_all_invoices grąžina žodynus iš repozitorijos JOIN užklausos), IR DB objektą (create_invoice grąžina tiesiog Invoice modelio eilutę) tuo pačiu kodu.
# dict'o atveju raktai PERVARDYTI (.label("invoice_id")/.label("order_id") get_all_invoices užklausoje), tad "saskaitos_id"/"uzsakymo_id" dict'e NIEKADA neegzistuoja - "obj.get(key)" tyliai grąžintų None, ne klaidą, ir nuoroda taptų "/invoices/None". ORM objekto (create_invoice) atveju TIKRAS atributo vardas vis tiek yra "saskaitos_id"/"uzsakymo_id" - tad dict ir ORM šakos reikalauja SKIRTINGŲ raktų vardų, ne bendro lambda.
def generate_invoice_links(invoice) -> list[dict]:
    if isinstance(invoice, dict):
        invoice_id, order_id = invoice.get("invoice_id"), invoice.get("order_id")
    else:
        invoice_id, order_id = invoice.saskaitos_id, invoice.uzsakymo_id
    return [
        {"rel": "self", "href": f"/invoices/{invoice_id}"},
        {"rel": "order", "href": f"/orders/{order_id}"},
        {"rel": "delete", "href": f"/invoices/{invoice_id}"}
    ]


# Grąžina VISŲ sąskaitų sąrašą KARTU su užsakymo ir kliento info (JOIN repozitorijoje) - kad frontend'ui nereikėtų atskirai užklausti kliento vardo kiekvienai eilutei.
@router.get("/", response_model=list[InvoiceOut], operation_id="getAllInvoices",
            dependencies=[Depends(require_perm(Perm.VIEW))])
def get_all_invoices(db: Session = Depends(get_db)):
    # Grąžina sąskaitas KARTU su susieto užsakymo ir kliento laukais (per JOIN) kaip žodynų sąrašą, ne Invoice objektus - response_model'io laukai (pvz. client_first_name) fiziškai yra KITOSE lentelėse, tad reikia sujungti SQL lygmeniu, ne Python kode.
    query = (
        db.query(
            Invoice.saskaitos_id.label("invoice_id"),
            Invoice.uzsakymo_id.label("order_id"),
            Order.kliento_id.label("kliento_id"),
            Invoice.suma.label("total"),
            Invoice.saskaitos_data.label("invoice_date"),
            Order.uzsakymo_busena.label("status"),
            func.coalesce(Invoice.gavejo_vardas, klientas_model.Client.vardas).label("client_first_name"),
            func.coalesce(Invoice.gavejo_pavarde, klientas_model.Client.pavarde).label("client_last_name"),
            Invoice.duomenys.label("duomenys"),
        )
        .join(Order, Invoice.uzsakymo_id == Order.uzsakymo_id)
        .join(klientas_model.Client, Order.kliento_id == klientas_model.Client.kliento_id)
        # Naujausios viršuje, kad ką tik išrašyta sąskaita būtų pirmame puslapyje.
        .order_by(Invoice.saskaitos_id.desc())
    )
    # "query.column_descriptions" - SQLAlchemy žino visų .label()'intų stulpelių pavadinimus; čia jie naudojami, kad kiekvieną grąžintą eilutę (tuple) paverstume į žodyną su tais pačiais vardais.
    keys = [col["name"] for col in query.column_descriptions]
    raw_data = []
    for row in query.all():
        d = dict(zip(keys, row))
        # saskaitos_data DB stulpelis gali grįžti kaip pilnas datetime - čia apkarpoma iki vien datos, kad atsakymas visada būtų vienodo formato.
        if isinstance(d["invoice_date"], datetime):
            d["invoice_date"] = d["invoice_date"].date()
        raw_data.append(d)
    # Prieš 007 migraciją išrašytos sąskaitos turinio neturi, todėl jis sudaromas iš dabartinio užsakymo.
    legacy = {d["order_id"]: d["total"] for d in raw_data if d["duomenys"] is None}
    if legacy:
        orders = db.query(Order).filter(Order.uzsakymo_id.in_(list(legacy))).all()
        details = invoice_service.build_details(db, [(order, legacy[order.uzsakymo_id]) for order in orders])
        for d in raw_data:
            d["duomenys"] = d["duomenys"] or details[d["order_id"]]
    return [
        {
            **invoice,
            "links": generate_invoice_links(invoice)
        }
        for invoice in raw_data
    ]

# Naujos sąskaitos kūrimas konkrečiam užsakymui - PIRMA tikrinamas duplikatas ir užsakymo/kliento egzistavimas, TADA kuriama sąskaita, kad nepavykęs DB įrašas (svetimas/neegzistuojantis order_id) niekada nenulūžtų su neaiškia 500 klaida.
@router.post("/", response_model=InvoiceOut, operation_id="createInvoice",
             dependencies=[Depends(require_perm(Perm.EDIT))])
def create_invoice(invoice: InvoiceCreate, db: Session = Depends(get_db)):
    existing = db.query(Invoice).filter(Invoice.uzsakymo_id == invoice.order_id).first()
    if existing:
        raise HTTPException(status_code=409, detail="Šis užsakymas jau turi sąskaitą.")

    order = db.query(Order).filter(Order.uzsakymo_id == invoice.order_id).populate_existing().with_for_update().first()
    if not order:
        raise HTTPException(status_code=404, detail="Užsakymas nerastas")
    if invoice.pradine_busena and not invoice.pradine_busena.matches(order):
        raise HTTPException(status_code=409, detail="Užsakymas pasikeitė. Patikrinkite naują sumą prieš išrašydami sąskaitą.")
    if order.uzsakymo_busena == "atšaukta":
        raise HTTPException(status_code=409, detail="Atšauktam užsakymui sąskaitos išrašyti negalima.")
    # Praktiškai NIEKADA neįvyksta (Order.kliento_id yra NOT NULL užsienio raktas į Klientai, kurio ištrinti negalima, kol yra susietų užsakymų) - bet patikra palikta kaip apsauga nuo nenuspėtų duomenų nesuderinamumų.
    client = db.query(klientas_model.Client).filter(klientas_model.Client.kliento_id == order.kliento_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Klientas nerastas")

    created = Invoice(
        uzsakymo_id=invoice.order_id,
        suma=invoice.total,
        saskaitos_data=invoice.invoice_date,
        gavejo_vardas=client.vardas,
        gavejo_pavarde=client.pavarde,
        duomenys=invoice_service.build_details(db, [(order, invoice.total)])[order.uzsakymo_id],
    )
    db.add(created)
    try:
        db.commit()
    except IntegrityError:
        # "existing" patikra aukščiau yra check-THEN-insert - du VIENU METU ateinantys createInvoice kreipiniai abu galėtų ją praeiti PRIEŠ bet kuriam užsicommit'inant . DB UNIQUE apribojimas (žr. models/invoice.py) yra TIKRA apsauga nuo šios lenktynių spragos - šis "except" tiesiog paverčia antrojo pralaimėtojo klaidą suprantama 409, ne neaiškia 500.
        db.rollback()
        raise HTTPException(status_code=409, detail="Šis užsakymas jau turi sąskaitą.")
    db.refresh(created)

    return {
        "invoice_id": created.saskaitos_id,
        "order_id": created.uzsakymo_id,
        "kliento_id": order.kliento_id,
        "total": created.suma,
        "invoice_date": str(created.saskaitos_data),
        "status": order.uzsakymo_busena,
        "client_first_name": client.vardas,
        "client_last_name": client.pavarde,
        "duomenys": created.duomenys,
        "links": generate_invoice_links(created)
    }

# Ištrina sąskaitą - ADMIN teisė, nes sąskaitos yra apskaitos/buhalterijos įrašai, ne laisvai redaguojami duomenys.
@router.delete("/{invoice_id}", operation_id="deleteInvoice", dependencies=[Depends(require_perm(Perm.ADMIN))])
def delete_invoice(invoice_id: int, db: Session = Depends(get_db)):
    invoice = db.query(Invoice).filter(Invoice.saskaitos_id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Sąskaita nerasta")
    db.delete(invoice)
    db.commit()
    return {"detail": "Invoice deleted"}

