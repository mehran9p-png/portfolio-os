"""Public, portfolio-independent price universe. Values on disk are strings."""

from datetime import UTC, datetime
from decimal import Decimal

from .adapters import SourceError, request
from .store import read, write
from .validate import public

COINS = {
    "BTC": "bitcoin",
    "ETH": "ethereum",
    "SOL": "solana",
    "USDT": "tether",
    "USDC": "usd-coin",
    "TRX": "tron",
    "TON": "the-open-network",
    "BNB": "binancecoin",
    "AVAX": "avalanche-2",
    "POL": "polygon-ecosystem-token",
}
NERKH = {"usd": "fx", "gold-18k": "GOLD18", "usdt": "usdtIrt", "coin-emami": "EMAMI"}


def parse(name, obj, now):
    rows = {}

    def add(key, value, stamp, stale=False):
        amount = Decimal(str(value))
        if amount.is_finite() and amount > 0:
            rows[key] = {
                "value": format(amount, "f"),
                "asOf": stamp,
                "source": name,
                "stale": stale,
            }

    if name == "NerkhAra":
        for row in obj["items"]:
            if row["id"] in NERKH and row["unit"] == "IRT":
                add(
                    NERKH[row["id"]],
                    row["price"],
                    row["updated_utc"].rstrip("Z") + "Z",
                    bool(obj.get("stale")),
                )
    if name == "Nobitex":
        row = obj["stats"]["usdt-rls"]
        if not row["isClosed"]:
            add("usdtIrt", Decimal(row["latest"]) / 10, now)
    if name == "CoinGecko":
        for k, coin in COINS.items():
            if coin in obj and obj[coin].get("usd"):
                stamp = datetime.fromtimestamp(
                    obj[coin]["last_updated_at"], UTC
                ).strftime("%Y-%m-%dT%H:%M:%SZ")
                add(k, obj[coin]["usd"], stamp)
    if name.startswith("Coinbase") and obj["data"]["currency"] == "USD":
        add(name.split()[-1], obj["data"]["amount"], now)
    return rows


def append_history(history, sources):
    maps = {}
    for symbol, data in sources.items():
        unit = "toman" if symbol in NERKH else "Tether (USDT)"
        if data.get("unit") != unit or data.get("id") != symbol:
            continue
        key = NERKH.get(symbol, symbol.upper())
        for day, price in data["points"][-400:]:
            if price and Decimal(price) > 0:
                maps.setdefault(day, {})[key] = Decimal(price)
    for day, item in sorted(maps.items()):
        row = history.setdefault(day, {"date": day, "prices": {}})["prices"]
        if item.get("fx") and item.get("usdtIrt"):
            item["USDT"] = item["usdtIrt"] / item["fx"]
        for key, amount in item.items():
            if key in ["ETH", "SOL", "BTC"]:
                if "USDT" not in item:
                    continue
                amount *= item["USDT"]
            row.setdefault(key, format(amount, ".12f"))


def run(fetch=request):
    now = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    old = read("data/market.json", {"quotes": {}, "sources": {}, "history": []})
    quotes = {k: dict(v, stale=True) for k, v in old["quotes"].items()}
    sources = old["sources"]

    def collect(name, url, params=None):
        try:
            rows = parse(name, fetch(url, params=params).json(parse_float=Decimal), now)
            if not rows:
                raise SourceError()
            sources[name] = {"success": now, "ok": True, "keys": list(rows)}
            for k, q in rows.items():
                if k not in quotes or quotes[k]["stale"]:
                    quotes[k] = q
        except (
            SourceError,
            ArithmeticError,
            KeyError,
            ValueError,
            TypeError,
            OverflowError,
        ):
            sources[name] = {**sources.get(name, {}), "ok": False}

    collect("NerkhAra", "https://nerkhara.com/api/v1/latest.json")
    collect(
        "Nobitex",
        "https://apiv2.nobitex.ir/market/stats",
        {"srcCurrency": "usdt", "dstCurrency": "rls"},
    )
    collect(
        "CoinGecko",
        "https://api.coingecko.com/api/v3/simple/price",
        {
            "ids": ",".join(COINS.values()),
            "vs_currencies": "usd",
            "include_last_updated_at": "true",
        },
    )
    for key in ["BTC", "ETH", "SOL", "USDT"]:
        if quotes.get(key, {}).get("stale", True):
            collect(
                "Coinbase " + key, f"https://api.coinbase.com/v2/prices/{key}-USD/spot"
            )
    history = {r["date"]: r for r in old["history"]}
    if len(history) < 365:
        datasets = {}
        for symbol in ["usd", "usdt", "gold-18k", "btc", "eth", "sol", "coin-emami"]:
            try:
                response = fetch(f"https://nerkhara.com/api/v1/history/{symbol}.json")
                datasets[symbol] = response.json(parse_float=Decimal)
            except (SourceError, ValueError):
                continue
        append_history(history, datasets)
    for k, q in quotes.items():
        if not q["stale"]:
            d = q["asOf"][:10]
            history.setdefault(d, {"date": d, "prices": {}})["prices"][k] = q["value"]
    result = {
        "quotes": quotes,
        "sources": sources,
        "history": [history[k] for k in sorted(history)[-1100:]],
        "updated": now,
    }
    result["tehran"] = old.get("tehran", {})
    public(result)
    write("data/market.json", result)


if __name__ == "__main__":
    run()
