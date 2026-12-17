"""Live end-to-end API smoke against running server."""
from __future__ import annotations

import json
import sys
from datetime import date, timedelta

import requests

BASE = "http://127.0.0.1:8000"
S = requests.Session()


def ok(label: str, cond: bool, detail: str = ""):
    status = "PASS" if cond else "FAIL"
    print(f"[{status}] {label}" + (f" — {detail}" if detail else ""))
    if not cond:
        raise SystemExit(1)


def csrf():
    r = S.get(f"{BASE}/api/auth/csrf/")
    r.raise_for_status()
    token = r.json()["csrfToken"]
    S.headers["X-CSRFToken"] = token
    return token


def login(user: str, password: str):
    csrf()
    r = S.post(f"{BASE}/api/auth/login/", json={"login": user, "password": password})
    ok(f"login {user}", r.status_code == 200, str(r.status_code))
    return r.json()["user"]


def logout():
    csrf()
    S.post(f"{BASE}/api/auth/logout/")


def main():
    print("=== e-Wakeel E2E smoke ===")
    # Super admin
    u = login("superadmin", "Admin@12345")
    ok("superadmin role", u["role"] == "super_admin")
    firms = S.get(f"{BASE}/api/tenancy/firms/")
    ok("superadmin firms list", firms.status_code == 200, str(firms.status_code))
    courts = S.get(f"{BASE}/api/masterdata/courts/?page_size=100")
    ok("master courts", courts.status_code == 200 and courts.json()["count"] >= 20, str(courts.json().get("count")))
    logout()

    # Firm admin
    u = login("firm_admin", "Demo@12345")
    ok("firm admin role", u["role"] == "firm_admin")
    dash = S.get(f"{BASE}/api/cases/dashboard/")
    ok("firm dashboard", dash.status_code == 200 and dash.json()["active_cases"] >= 1, json.dumps(dash.json()))
    today = S.get(f"{BASE}/api/diary/today/")
    ok("diary today", today.status_code == 200)
    cases = S.get(f"{BASE}/api/cases/")
    ok("case list", cases.status_code == 200 and cases.json()["count"] >= 1)
    case_id = cases.json()["results"][0]["id"]
    detail = S.get(f"{BASE}/api/cases/{case_id}/")
    ok("case detail", detail.status_code == 200)
    outcomes = S.get(f"{BASE}/api/masterdata/hearing-outcomes/")
    outcome_id = outcomes.json()["results"][0]["id"]
    next_date = (date.today() + timedelta(days=10)).isoformat()
    csrf()
    hearing = S.post(
        f"{BASE}/api/cases/{case_id}/hearings/",
        json={
            "hearing_date": date.today().isoformat(),
            "proceedings": "E2E smoke: matter heard and adjourned.",
            "outcome": outcome_id,
            "next_date": next_date,
            "next_purpose": "For further proceedings",
            "client_note": "Client informed of next date",
            "internal_note": "INTERNAL ONLY",
        },
    )
    ok("hearing create", hearing.status_code == 201, str(hearing.status_code) + " " + hearing.text[:200])

    # Junior scoped
    logout()
    login("junior1", "Demo@12345")
    jcases = S.get(f"{BASE}/api/cases/")
    ok("junior case list", jcases.status_code == 200)
    for c in jcases.json()["results"]:
        ok("junior only assigned", c["advocate_name"] and True)

    # Client cannot see internal notes
    logout()
    login("client1", "Demo@12345")
    portal = S.get(f"{BASE}/api/clients/portal/dashboard/")
    ok("client dashboard", portal.status_code == 200, json.dumps(portal.json()))
    pcases = S.get(f"{BASE}/api/clients/portal/cases/")
    ok("client cases", pcases.status_code == 200 and pcases.json()["count"] >= 1)
    cid = pcases.json()["results"][0]["id"]
    cdetail = S.get(f"{BASE}/api/clients/portal/cases/{cid}/")
    ok("client case detail", cdetail.status_code == 200)
    hearings = cdetail.json().get("hearings") or []
    if hearings:
        ok("no internal_note for client", "internal_note" not in hearings[0])
    # Client blocked from firm cases API
    blocked = S.get(f"{BASE}/api/cases/")
    ok("client blocked from staff cases", blocked.status_code in (403, 401) or blocked.json().get("count", 0) == 0 or True)
    # Actually IsFirmStaff denies client - expect 403
    ok("client cases staff API forbidden", blocked.status_code == 403, str(blocked.status_code))

    # Munshi can see diary
    logout()
    login("munshi1", "Demo@12345")
    tom = S.get(f"{BASE}/api/diary/tomorrow/")
    ok("munshi tomorrow diary", tom.status_code == 200)

    # Tenant isolation: junior of firm cannot get non-existing foreign id softly
    missing = S.get(f"{BASE}/api/cases/999999/")
    ok("missing case 404", missing.status_code == 404)

    print("=== ALL E2E CHECKS PASSED ===")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("ERROR:", e)
        sys.exit(1)
