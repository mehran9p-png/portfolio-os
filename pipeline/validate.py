"""Validator for the exact JSON Schema vocabulary used in this repository."""

import re
from decimal import Decimal
from pathlib import Path

from .store import read


def _require(ok):
    if not ok:
        raise ValueError("Invalid data")


def check(value, schema):
    if isinstance(schema, str):
        schema = read(f"schemas/{schema}.json")
    if "anyOf" in schema:
        for option in schema["anyOf"]:
            try:
                return check(value, option)
            except ValueError:
                continue
        raise ValueError("No matching schema")
    if "type" in schema:
        types = {
            "array": list,
            "object": dict,
            "integer": int,
            "null": type(None),
            "string": str,
            "boolean": bool,
        }
        _require(type(value) is types[schema["type"]])
    if "const" in schema:
        _require(type(value) is type(schema["const"]) and value == schema["const"])
    if "enum" in schema:
        _require(value in schema["enum"])
    if isinstance(value, str):
        _require(re.search(schema.get("pattern", ""), value))
        _require(len(value) <= schema.get("maxLength", len(value)))
    if isinstance(value, list):
        for item in value:
            check(item, schema.get("items", {}))
    if isinstance(value, dict):
        _require(set(schema.get("required", [])) <= value.keys())
        for key, item in value.items():
            rule = schema.get("properties", {}).get(
                key, schema.get("additionalProperties", {})
            )
            _require(rule is not False)
            check(item, rule)
    return value


def public(value):
    if isinstance(value, dict):
        _require(
            not (
                {"holdings", "transactions", "journal", "wallet", "address"}
                & {k.casefold() for k in value}
            )
        )
        for item in value.values():
            public(item)
    elif isinstance(value, list):
        for item in value:
            public(item)


def accept(value, previous, limit, confirm=None):
    price = Decimal(value)
    if not price.is_finite() or price <= 0:
        return False
    if not previous or abs(price / Decimal(previous) - 1) * 100 <= Decimal(limit):
        return True
    return confirm is not None and abs(Decimal(confirm) / price - 1) <= Decimal("0.03")


def audit():
    for path in Path("data").rglob("*"):
        if not path.is_file():
            continue
        _require(path.suffix == ".json")
        data = read(path)
        public(data)
        history = path.parent.name == "history"
        check(data, "history" if history else path.stem)
        if history:
            dates = [r["date"] for r in data]
            _require(
                sorted(set(dates)) == dates
                and all(d.startswith(path.stem + "-") for d in dates)
            )


if __name__ == "__main__":
    audit()
