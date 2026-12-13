from datetime import date
from decimal import Decimal

import pytest

from app.models.order import Order
from app.services.invoice_service import _lines
from app.services.pricing_service import ExtraPrice

FLEX = ExtraPrice("lankstus_atsaukimas", "Lankstus atšaukimas", Decimal("3.00"))


def _order(total, days=3, discount=0, extras=False):
    return Order(
        nuomos_data=date(2027, 4, 1), grazinimo_data=date(2027, 4, 1 + days),
        bendra_kaina=Decimal(str(total)), taikyta_nuolaida_eur=Decimal(str(discount)), turi_papildomas_paslaugas=extras,
    )


@pytest.mark.parametrize("order, extras, total, expected", [
    (_order(99, extras=True), [FLEX], 99, [("Automobilio nuoma", 3, 90), ("Lankstus atšaukimas", 3, 9)]),
    (_order(100), [], 100, [("Automobilio nuoma", 1, 100)]),
    (_order(80, discount=10), [], 80, [("Automobilio nuoma", 3, 90), ("Nuolaida", 1, -10)]),
    (_order(90), [], 95.5, [("Automobilio nuoma", 3, 90), ("Sumos korekcija", 1, 5.5)]),
    (_order(90, extras=True), [], 90, [("Automobilio nuoma su papildomomis paslaugomis", 3, 90)]),
    (_order(40, days=0), [], 40, [("Automobilio nuoma", 1, 40)]),
])
def test_lines_always_add_up_to_the_invoice_total(order, extras, total, expected):
    lines = _lines(order, extras, Decimal(str(total)).quantize(Decimal("0.01")))
    assert [(line["pavadinimas"], line["kiekis"], line["suma"]) for line in lines] == expected
    assert sum(Decimal(str(line["suma"])) for line in lines) == Decimal(str(total))
    assert all(round(line["kiekis"] * line["kaina"], 2) == line["suma"] for line in lines)
