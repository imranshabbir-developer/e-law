import pytest

from apps.accounts.models import User, UserRole
from apps.cases.models import Case, Hearing
from apps.clients.models import AccessScope, ClientAccount, ClientUser
from tests.conftest import auth_client


@pytest.mark.django_db
def test_next_date_rule(
    admin_a, province, district, court_level, court, category, stage, outcome_adjourned
):
    case = Case.objects.create(
        firm=admin_a.firm,
        title="Rule Case",
        category=category,
        province=province,
        district=district,
        court_level=court_level,
        court=court,
        side_represented="Plaintiff",
        assigned_advocate=admin_a,
        current_stage=stage,
        next_hearing_date="2026-03-01",
    )
    client = auth_client(admin_a)
    bad = client.post(
        f"/api/cases/{case.id}/hearings/",
        {
            "hearing_date": "2026-03-01",
            "outcome": outcome_adjourned.id,
            "proceedings": "Heard briefly",
        },
        format="json",
    )
    assert bad.status_code == 400

    good = client.post(
        f"/api/cases/{case.id}/hearings/",
        {
            "hearing_date": "2026-03-01",
            "outcome": outcome_adjourned.id,
            "proceedings": "Adjourned",
            "next_date": "2026-04-15",
            "next_purpose": "Evidence",
            "internal_note": "SECRET",
            "client_note": "Next date fixed",
        },
        format="json",
    )
    assert good.status_code == 201, good.content
    case.refresh_from_db()
    assert str(case.next_hearing_date) == "2026-04-15"
    assert Hearing.objects.filter(case=case).count() == 1


@pytest.mark.django_db
def test_hearing_append_only(
    admin_a, province, district, court_level, court, category, stage, outcome_adjourned
):
    case = Case.objects.create(
        firm=admin_a.firm,
        title="History",
        category=category,
        province=province,
        district=district,
        court_level=court_level,
        court=court,
        side_represented="Plaintiff",
        assigned_advocate=admin_a,
        current_stage=stage,
        next_hearing_date="2026-03-01",
    )
    h = Hearing.objects.create(
        case=case,
        hearing_date="2026-03-01",
        proceedings="Old",
        outcome=outcome_adjourned,
        next_date="2026-04-01",
        recorded_by=admin_a,
    )
    with pytest.raises(ValueError):
        h.proceedings = "Changed"
        h.save()


@pytest.mark.django_db
def test_client_cannot_see_internal_notes(
    admin_a, province, district, court_level, court, category, stage, outcome_adjourned
):
    account = ClientAccount.objects.create(firm=admin_a.firm, name="Client Co")
    client_user = User.objects.create_user(
        username="client1",
        email="client1@example.com",
        password="Passw0rd!",
        role=UserRole.CLIENT,
        firm=admin_a.firm,
    )
    ClientUser.objects.create(
        client_account=account, user=client_user, access_scope=AccessScope.ALL
    )
    case = Case.objects.create(
        firm=admin_a.firm,
        title="Client Case",
        category=category,
        province=province,
        district=district,
        court_level=court_level,
        court=court,
        side_represented="Plaintiff",
        assigned_advocate=admin_a,
        current_stage=stage,
        next_hearing_date="2026-03-01",
        client=account,
    )
    Hearing.objects.create(
        case=case,
        hearing_date="2026-03-01",
        proceedings="Public",
        outcome=outcome_adjourned,
        next_date="2026-04-01",
        internal_note="NEVER SHOW",
        client_note="Visible note",
        recorded_by=admin_a,
    )
    client = auth_client(client_user)
    resp = client.get(f"/api/clients/portal/cases/{case.id}/")
    assert resp.status_code == 200
    hearings = resp.data["hearings"]
    assert hearings
    assert "internal_note" not in hearings[0]
    assert hearings[0]["client_note"] == "Visible note"
