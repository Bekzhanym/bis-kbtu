def test_only_untouched_demo_labels_are_localizable(client, admin):
    def food(path):
        data = client.get(path, headers=admin).json()
        rows = data["categories"] if isinstance(data, dict) else data
        return next(row for row in rows if row["category_id"] == 1)

    def assert_source(expected):
        for path in ("/api/categories", "/api/transactions", "/api/budgets",
                     "/api/reports/monthly?month=2026-10-01", "/api/reports/compare?month=2026-10-01"):
            assert food(path)["is_seed_category"] is expected, path

    assert_source(True)
    custom = client.post("/api/categories", json={"category_name": "Test"}, headers=admin)
    assert custom.status_code == 201
    assert custom.json()["is_seed_category"] is False
    # Once an admin replaces a label, even an identical later spelling is user-authored.
    for name in ("Renamed", "Food"):
        r = client.patch("/api/categories/1", json={"category_name": name}, headers=admin)
        assert r.status_code == 200
        assert r.json()["is_seed_category"] is False
    assert_source(False)
