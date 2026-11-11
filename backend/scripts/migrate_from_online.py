"""One-time copy of all data (records, photos, signatures) from the online app into this local install.

Usage (inside the backend container):
  python scripts/migrate_from_online.py --source https://ONLINE-URL --email ADMIN_EMAIL --password 'ADMIN_PASSWORD'
"""
import argparse
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
from bson import json_util
from pymongo import MongoClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from local_storage import LocalStore  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True, help="Online app URL, e.g. https://myapp.emergent.host")
    ap.add_argument("--email", required=True)
    ap.add_argument("--password", required=True)
    ap.add_argument("--no-files", action="store_true", help="Skip photos/signatures")
    args = ap.parse_args()

    base = args.source.rstrip("/") + "/api"
    print(f"Signing in to {base} ...")
    r = requests.post(f"{base}/auth/login", json={"email": args.email, "password": args.password}, timeout=60)
    if r.status_code != 200:
        sys.exit(f"Login failed ({r.status_code}): {r.text[:200]}")
    session = requests.Session()
    session.headers["Authorization"] = f"Bearer {r.json()['access_token']}"

    m = session.get(f"{base}/admin/backup/manifest", timeout=120)
    if m.status_code != 200:
        sys.exit(f"Export failed ({m.status_code}). Is the online app published with the latest code?")
    manifest = m.json()

    # Download everything first so a network failure leaves the local data untouched.
    collections = {}
    for name in manifest["collections"]:
        resp = session.get(f"{base}/admin/backup/collection/{name}", timeout=300)
        resp.raise_for_status()
        collections[name] = json_util.loads(resp.text)
        print(f"  downloaded {name}: {len(collections[name])}")

    store = LocalStore(os.environ["LOCAL_STORAGE_DIR"])
    missing = []

    def fetch(path):
        try:
            resp = session.get(f"{base}/files/{path}", timeout=120)
            resp.raise_for_status()
            store.put(path, resp.content)
            return True
        except Exception:
            missing.append(path)
            return False

    files = 0
    if not args.no_files and manifest["files"]:
        print(f"  downloading {len(manifest['files'])} photos/signatures ...")
        with ThreadPoolExecutor(max_workers=6) as pool:
            files = sum(pool.map(fetch, manifest["files"]))

    db = MongoClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    for name, docs in collections.items():
        db[name].delete_many({})
        if docs:
            db[name].insert_many(docs)
    print(f"  restored {sum(len(d) for d in collections.values())} records, {files} files")
    if missing:
        print(f"  WARNING: {len(missing)} file(s) could not be downloaded")
    print("Done. Restart the backend, then sign in with your ONLINE admin account.")


if __name__ == "__main__":
    main()
