from tests.conftest import CLIENT, OTHER

H = {"X-Client-Id": CLIENT}
H2 = {"X-Client-Id": OTHER}


def drill(rid="d1", n=4):
    return {"id": rid, "kind": "drill", "cat": "Logic", "n": n, "of": 6, "at": 1}


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_records_need_a_valid_client_id(client):
    assert client.get("/api/records").status_code == 400
    assert client.get("/api/records", headers={"X-Client-Id": "bad id!"}).status_code == 400
    assert client.put("/api/records/d1", json=drill(), headers={"X-Client-Id": "x"}).status_code == 400


def test_save_list_update_delete(client):
    assert client.get("/api/records", headers=H).json() == []
    assert client.put("/api/records/d1", json=drill(), headers=H).status_code == 200
    assert client.put("/api/records/d1", json=drill(n=6), headers=H).status_code == 200
    assert client.get("/api/records", headers=H).json() == [drill(n=6)]
    assert client.delete("/api/records/d1", headers=H).status_code == 204
    assert client.get("/api/records", headers=H).json() == []
    # deleting again is not an error
    assert client.delete("/api/records/d1", headers=H).status_code == 204


def test_clients_are_kept_apart(client):
    client.put("/api/records/d1", json=drill(), headers=H)
    assert client.get("/api/records", headers=H2).json() == []
    client.delete("/api/records/d1", headers=H2)
    assert len(client.get("/api/records", headers=H).json()) == 1


def test_validation(client):
    assert client.put("/api/records/d1", json=drill("d2"), headers=H).status_code == 422  # id mismatch
    assert client.put("/api/records/d1", json={"id": "d1", "kind": "nope"}, headers=H).status_code == 422
    assert client.put("/api/records/d1", json=[1, 2], headers=H).status_code == 422
    bad = client.put("/api/records/d1", content=b"{not json", headers={**H, "Content-Type": "application/json"})
    assert bad.status_code == 400
    assert client.put("/api/records/bad%20id", json=drill("bad id"), headers=H).status_code == 422


def test_size_and_count_limits(make_client):
    c = make_client(max_record_bytes=200, max_records_per_client=2)
    big = {**drill(), "pad": "x" * 500}
    assert c.put("/api/records/d1", json=big, headers=H).status_code == 413
    assert c.put("/api/records/a", json=drill("a"), headers=H).status_code == 200
    assert c.put("/api/records/b", json=drill("b"), headers=H).status_code == 200
    assert c.put("/api/records/c", json=drill("c"), headers=H).status_code == 409
    # updating an existing record is still allowed at the limit
    assert c.put("/api/records/a", json=drill("a", n=5), headers=H).status_code == 200


def test_data_survives_a_restart(make_client, tmp_path):
    db = tmp_path / "persist.db"
    make_client(database_path=db).put("/api/records/d1", json=drill(), headers=H)
    assert make_client(database_path=db).get("/api/records", headers=H).json() == [drill()]


def test_cors_allows_the_dev_server(client):
    r = client.options(
        "/api/records",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "PUT",
            "Access-Control-Request-Headers": "X-Client-Id, Content-Type",
        },
    )
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_root_explains_missing_frontend(client):
    r = client.get("/")
    assert r.status_code == 200
    assert "frontend has not been built" in r.json()["message"]


def test_serves_built_frontend(make_client, tmp_path):
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<!doctype html><title>Adaptive IQ Trainer</title>")
    (dist / "assets" / "app.js").write_text("console.log(1)")
    c = make_client(frontend_dist=dist)
    assert "Adaptive IQ Trainer" in c.get("/").text
    assert c.get("/assets/app.js").status_code == 200
    assert c.get("/api/health").json()["status"] == "ok"  # API still wins over static files
