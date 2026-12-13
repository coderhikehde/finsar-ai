#!/usr/bin/env python3
"""Import FinSAR account or transaction CSV files through the REST API."""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta
from pathlib import Path

RELATIVE_TIME = re.compile(r"^now(?:([+-])(\d+)([smh]))?$")


def request_json(url: str, method: str, payload: dict | None = None, token: str | None = None,
                 idempotency_key: str | None = None) -> dict:
    body = json.dumps(payload).encode() if payload is not None else None
    headers = {"Accept": "application/json"}
    if body is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if idempotency_key:
        headers["Idempotency-Key"] = idempotency_key
    request = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            raw = response.read().decode()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as error:
        detail = error.read().decode()
        raise RuntimeError(f"{method} {url} -> HTTP {error.code}: {detail}") from error


def login(base_url: str, username: str, password: str) -> str:
    response = request_json(
        f"{base_url}/api/auth/login",
        "POST",
        {"username": username, "password": password},
    )
    return response["accessToken"]


def parse_timestamp(value: str) -> str | None:
    value = (value or "").strip()
    if not value:
        return None
    match = RELATIVE_TIME.match(value)
    if not match:
        return value
    now = datetime.now()
    if not match.group(1):
        return now.strftime("%Y-%m-%dT%H:%M:%S")
    sign, amount, unit = match.group(1), int(match.group(2)), match.group(3)
    delta = {"s": timedelta(seconds=amount), "m": timedelta(minutes=amount), "h": timedelta(hours=amount)}[unit]
    target = now - delta if sign == "-" else now + delta
    return target.strftime("%Y-%m-%dT%H:%M:%S")


def read_rows(path: Path) -> tuple[list[str], list[dict]]:
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        return reader.fieldnames or [], list(reader)


def import_accounts(base_url: str, token: str, rows: list[dict]) -> None:
    for index, row in enumerate(rows, start=1):
        payload = {
            "accountNumber": row["accountNumber"].strip(),
            "holderName": row["holderName"].strip(),
            "occupation": row["occupation"].strip(),
            "declaredMonthlyIncome": float(row["declaredMonthlyIncome"]),
            "currentBalance": float(row["currentBalance"]),
            "accountType": row.get("accountType") or "SAVINGS",
            "pan": (row.get("pan") or "").strip(),
            "kycStatus": row.get("kycStatus") or "PENDING",
            "riskStatus": row.get("riskStatus") or "NORMAL",
        }
        result = request_json(f"{base_url}/api/v1/accounts", "POST", payload, token)
        print(f"account {index}/{len(rows)}: #{result.get('accountNumber')} {result.get('holderName')}")


def import_transactions(base_url: str, token: str, rows: list[dict], batch_size: int,
                        source_hash: str) -> None:
    batches = [rows[index:index + batch_size] for index in range(0, len(rows), batch_size)]
    for index, batch in enumerate(batches, start=1):
        payload = {
            "transactions": [
                {
                    "fromAccount": row["fromAccount"].strip(),
                    "toAccount": row["toAccount"].strip(),
                    "amount": float(row["amount"]),
                    "timestamp": parse_timestamp(row.get("timestamp", "")),
                    "channel": (row.get("channel") or "UPI").strip().upper(),
                    "flagReason": (row.get("flagReason") or "").strip() or None,
                    "country": (row.get("country") or "").strip() or None,
                }
                for row in batch
            ]
        }
        key = f"csv-{source_hash[:16]}-{index:04d}"
        result = request_json(
            f"{base_url}/api/v1/transactions/batch",
            "POST",
            payload,
            token,
            idempotency_key=key,
        )
        print(
            f"batch {index}/{len(batches)}: accepted={result.get('accepted')} "
            f"duplicate={result.get('duplicate')} request={result.get('requestId')}"
        )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_file", type=Path)
    parser.add_argument("--base-url", default="http://localhost:8080")
    parser.add_argument("--username", default="admin")
    parser.add_argument("--password", required=True)
    parser.add_argument("--batch-size", type=int, default=100)
    args = parser.parse_args()

    if not args.csv_file.exists():
        print(f"File not found: {args.csv_file}", file=sys.stderr)
        return 1
    if not 1 <= args.batch_size <= 1000:
        print("--batch-size must be between 1 and 1000", file=sys.stderr)
        return 1

    fields, rows = read_rows(args.csv_file)
    if not rows:
        print("CSV has no data rows", file=sys.stderr)
        return 1

    token = login(args.base_url.rstrip("/"), args.username, args.password)
    base_url = args.base_url.rstrip("/")
    if "accountNumber" in fields:
        import_accounts(base_url, token, rows)
    elif "fromAccount" in fields and "toAccount" in fields:
        source_hash = hashlib.sha256(args.csv_file.read_bytes()).hexdigest()
        import_transactions(base_url, token, rows, args.batch_size, source_hash)
    else:
        print("Unrecognised CSV: expected accountNumber or fromAccount/toAccount columns", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
