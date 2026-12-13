"""Sąskaitos turinys: pardavėjas, eilutės ir sąlygos. Išrašant jis įrašomas į Saskaitos.duomenys ir nebekinta."""
from collections import defaultdict
from collections.abc import Sequence
from datetime import timezone
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy.orm import Session

from app.models.car import Car
from app.models.extra import Extra, ReservationExtra
from app.models.order import Order
from app.models.reservation import Reservation
from app.services.booking_rules import VILNIUS
from app.services.pricing_service import ExtraPrice

CENT = Decimal("0.01")

# Demonstraciniai įmonės rekvizitai. Prieš tikrą naudojimą pakeisti tikrais.
SELLER = {
    "pavadinimas": "UAB „AutoRent“",
    "imones_kodas": "123456789",
    "adresas": "Gedimino pr. 1, Vilnius",
    "pvm": "Ne PVM mokėtojas",
    "telefonas": "+370 600 00000",
    "el_pastas": "info@autorent.lt",
}
SERIES = "AR"
PAYMENT_TERMS = "Apmokama padalinyje atsiimant automobilį."


def _money(value) -> Decimal:
    return Decimal(str(value)).quantize(CENT, rounding=ROUND_HALF_UP)


def _line(name: str, quantity: int, unit: str, price: Decimal, total: Decimal) -> dict:
    return {"pavadinimas": name, "kiekis": quantity, "vienetas": unit, "kaina": float(price), "suma": float(total)}


# Eilučių suma visada lygi sąskaitos sumai: nuolaida ir darbuotojo pakeista suma rodomos atskiromis eilutėmis.
def _lines(order: Order, extras: list[ExtraPrice], total: Decimal) -> list[dict]:
    days = max(1, (order.grazinimo_data - order.nuomos_data).days)
    discount = _money(order.taikyta_nuolaida_eur or 0)
    extra_lines = [
        _line(extra.pavadinimas, days, "para", _money(extra.kaina_parai), _money(_money(extra.kaina_parai) * days))
        for extra in extras
    ]
    rental = _money(order.bendra_kaina) + discount - sum((_money(line["suma"]) for line in extra_lines), Decimal(0))
    name = "Automobilio nuoma"
    if rental < 0:
        extra_lines, rental = [], _money(order.bendra_kaina) + discount
    if order.turi_papildomas_paslaugas and not extra_lines:
        name = "Automobilio nuoma su papildomomis paslaugomis"

    rate = _money(rental / days)
    # Jei suma nesidalija į paras be liekanos, rodoma viena nuoma, kad kiekis × kaina visada sutaptų su suma.
    lines = [
        _line(name, days, "para", rate, rental) if rate * days == rental else _line(name, 1, "nuoma", rental, rental),
        *extra_lines,
    ]
    if discount:
        lines.append(_line("Nuolaida", 1, "vnt.", -discount, -discount))
    difference = total - sum((_money(line["suma"]) for line in lines), Decimal(0))
    if difference:
        lines.append(_line("Sumos korekcija", 1, "vnt.", difference, difference))
    return lines


# Turinys sudaromas keliems užsakymams iš karto, kad senų sąskaitų sąrašui nereikėtų užklausos kiekvienai eilutei.
def build_details(db: Session, items: Sequence[tuple[Order, Decimal]]) -> dict[int, dict]:
    if not items:
        return {}
    cars = {car.automobilio_id: car for car in db.query(Car).filter(Car.automobilio_id.in_({o.automobilio_id for o, _ in items}))}
    reservation_ids = {order.rezervacijos_id for order, _ in items if order.rezervacijos_id is not None}
    reservations, extras = {}, defaultdict(list)
    if reservation_ids:
        reservations = {
            row.rezervacijos_id: row
            for row in db.query(Reservation).filter(Reservation.rezervacijos_id.in_(reservation_ids))
        }
        rows = (
            db.query(Extra, ReservationExtra)
            .join(ReservationExtra, ReservationExtra.paslaugos_id == Extra.paslaugos_id)
            .filter(ReservationExtra.rezervacijos_id.in_(reservation_ids))
            .order_by(Extra.paslaugos_id)
        )
        for extra, link in rows:
            extras[link.rezervacijos_id].append(ExtraPrice(extra.kodas, extra.pavadinimas, link.kaina_parai))

    details = {}
    for order, total in items:
        car, reservation = cars[order.automobilio_id], reservations.get(order.rezervacijos_id)
        terms = None
        if reservation is not None and reservation.salygu_versija:
            accepted = reservation.salygos_priimtos.replace(tzinfo=timezone.utc).astimezone(VILNIUS).date()
            terms = {"versija": reservation.salygu_versija, "priimta": accepted.isoformat()}
        details[order.uzsakymo_id] = {
            "serija": SERIES,
            "pardavejas": SELLER,
            "automobilis": f"{car.marke} {car.modelis}",
            "valstybinis_numeris": car.numeris,
            "nuo": order.nuomos_data.isoformat(),
            "iki": order.grazinimo_data.isoformat(),
            "eilutes": _lines(order, extras.get(order.rezervacijos_id, []), _money(total)),
            "apmokejimas": PAYMENT_TERMS,
            "salygos": terms,
        }
    return details
