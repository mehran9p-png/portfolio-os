from datetime import UTC, datetime
from decimal import Decimal

from .adapters import SourceError, quote
from .signals import build, extras
from .store import read, upsert, write
from .validate import accept, check, public


def collect(asset, old, now):
    field = "value" if asset["class"] == "fx" else "priceUsd"
    previous = old and old[field]
    candidates = {}
    for source in asset["sources"]:
        try:
            value = quote(source, asset)
        except SourceError:
            continue
        supported = any(
            accept(value, previous, asset["limitPct"], price)
            for name, price in candidates.items()
            if name != source["name"]
        )
        if supported or accept(value, previous, asset["limitPct"]):
            return {field: value, "asOf": now, "source": source["name"], "stale": False}
        candidates[source["name"]] = value
    if old:
        return {
            field: old[field],
            "source": old["source"],
            "asOf": old["asOf"],
            "stale": True,
        }
    return None


def run(now=None):
    now = now or datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    old = read("data/prices.json")
    assets = read("config/assets.json")
    fx = collect(assets["usdIrt"], old["usdIrt"], now)
    data = {"schemaVersion": 2, "generatedAt": now, "usdIrt": fx, "assets": {}}
    daily = {}
    for key, spec in assets.items():
        if key == "usdIrt":
            continue
        price = collect(spec, old["assets"].get(key), now)
        if price:
            data["assets"][key] = price
            if not price["stale"]:
                daily[key] = format(Decimal(price["priceUsd"]), ".12f")
                if fx and not fx["stale"]:
                    price["priceIrt"] = format(
                        Decimal(price["priceUsd"]) * Decimal(fx["value"]), ".6f"
                    )
    signals = build(data, old, assets, extras())
    public([data, signals])
    check(data, "prices")
    check(signals, "signals")
    if daily or (fx and not fx["stale"]):
        upsert(
            {
                "date": now[:10],
                "prices": daily,
                "usdIrt": fx["value"] if fx and not fx["stale"] else None,
            }
        )
    write("data/prices.json", data)
    write("data/signals.json", signals)


if __name__ == "__main__":
    run()
