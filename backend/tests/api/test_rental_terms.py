import re

from app.services import booking_rules, rental_terms
from tests.helpers import API


def _terms(client):
    resp = client.get(f"{API}/public/terms")
    assert resp.status_code == 200
    return resp.json()


def _text(body, code):
    section = next(section for section in body["skyriai"] if section["kodas"] == code)
    return " ".join(section["punktai"])


def test_terms_are_public_and_versioned(client):
    body = _terms(client)
    assert body["versija"] == rental_terms.TERMS_VERSION == "2026-12-12"
    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", body["versija"])


def test_terms_cover_everything_customer_must_see_before_confirming(client):
    codes = [section["kodas"] for section in _terms(client)["skyriai"]]
    assert codes == ["kaina", "atsaukimas", "paemimas", "draudimas", "uzsienis"]


def test_cancellation_text_matches_self_service_and_branch_rules(client):
    text = _text(_terms(client), "atsaukimas")
    assert "kreipkitės į padalinį" in text
    assert f"Likus bent {rental_terms.FREE_CANCELLATION_HOURS} val." in text
    assert "nemokamai atšaukti paskyroje arba programėlėje" in text
    assert f"Likus mažiau nei {rental_terms.FREE_CANCELLATION_HOURS} val." in text
    assert "Lankstus atšaukimas" in text
    assert "iki numatyto paėmimo laiko" in text
    assert "lieka mokėtina paslaugos suma" in text
    assert "už paslaugą mokėti nereikia" in text


def test_pickup_text_matches_booking_rules(client):
    text = _text(_terms(client), "paemimas")
    assert f"nuo {booking_rules.PICKUP_FROM_HOUR}:00 iki {booking_rules.PICKUP_TO_HOUR}:00" in text
    assert f"iki {booking_rules.RETURN_BY_HOUR}:00" in text


def test_pickup_section_requires_identity_document_and_driving_licence(client):
    text = _text(_terms(client), "paemimas")
    assert "galiojančio vairuotojo pažymėjimo ir asmens dokumento" in text


def test_terms_include_age_fuel_and_payment_rules(client):
    body = _terms(client)
    assert "sulaukęs 18 metų" in _text(body, "paemimas")
    assert "tokiu pačiu kuro kiekiu" in _text(body, "paemimas")
    assert "sumokama padalinyje atsiimant" in _text(body, "kaina")


def test_price_section_states_country_neutrality(client):
    assert "nepriklauso nuo pilietybės ar gyvenamosios šalies" in _text(_terms(client), "kaina")
