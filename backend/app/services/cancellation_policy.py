"""Atšaukimo pasekmė: nemokamai ar su mokesčiu. Gryna logika – skaičiai imami iš nuomos sąlygų (rental_terms)."""
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from decimal import Decimal

from app.models.reservation import Reservation
from app.services import booking_rules, pricing_service, rental_terms, reservation_lifecycle

# Sąlygų versijos, kurių priimtame tekste yra 48 val. taisyklė ir vėlyvo atšaukimo mokestis.
# Kol tokios versijos nėra, mokestis netaikomas: vėlyvas atšaukimas vyksta per padalinį.
FEE_TERMS_VERSIONS: frozenset[str] = frozenset()
FLEXIBLE_EXTRA = "lankstus_atsaukimas"
CANCEL_NOT_ALLOWED = "Šios rezervacijos atšaukti nebegalima"
CANCEL_AT_BRANCH = "Dėl rezervacijos atšaukimo kreipkitės į padalinį."


@dataclass(frozen=True)
class CancellationOutcome:
    # False – paėmimo laikas jau atėjo, programėlėje atšaukti nebegalima.
    galima: bool
    nemokamai: bool
    mokestis: Decimal
    valandu_iki_paemimo: float
    # Nemokamo atšaukimo riba arba lanksčios paslaugos terminas (UTC).
    nemokamai_iki: datetime
    lankstus: bool = False


def evaluate(
    pickup_date: date,
    pickup_hour: int | None,
    daily_rate: Decimal,
    total: Decimal,
    now_utc: datetime,
    flexible_fee: Decimal | None = None,
) -> CancellationOutcome:
    pickup = booking_rules.pickup_moment_utc(pickup_date, pickup_hour)
    hours_left = (pickup - now_utc).total_seconds() / 3600
    free_until = pickup - timedelta(hours=rental_terms.FREE_CANCELLATION_HOURS)

    if hours_left <= 0:
        return CancellationOutcome(False, False, Decimal("0.00"), hours_left, free_until)
    if flexible_fee is not None:
        return CancellationOutcome(True, flexible_fee == 0, flexible_fee, hours_left, pickup, lankstus=True)
    if hours_left >= rental_terms.FREE_CANCELLATION_HOURS:
        return CancellationOutcome(True, True, Decimal("0.00"), hours_left, free_until)

    fee = min(Decimal(daily_rate) * rental_terms.LATE_CANCELLATION_FEE_DAYS, Decimal(total))
    return CancellationOutcome(True, False, fee.quantize(Decimal("0.01")), hours_left, free_until)


def customer_outcome(
    reservation: Reservation, quote: pricing_service.Quote, stage: str, now_utc: datetime,
) -> tuple[CancellationOutcome | None, str | None]:
    if not reservation_lifecycle.can(stage, reservation_lifecycle.ACTION_CANCEL):
        return None, CANCEL_NOT_ALLOWED

    flexible_fee = next((line.suma for line in quote.paslaugos if line.kodas == FLEXIBLE_EXTRA), None)
    outcome = evaluate(
        reservation.rezervacijos_pradzia, reservation.paemimo_valanda,
        quote.kaina_parai, quote.viso, now_utc, flexible_fee,
    )
    if not outcome.galima:
        return None, CANCEL_NOT_ALLOWED
    if not outcome.lankstus and not outcome.nemokamai and reservation.salygu_versija not in FEE_TERMS_VERSIONS:
        return None, CANCEL_AT_BRANCH
    return outcome, None
