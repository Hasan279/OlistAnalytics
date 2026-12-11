#!/usr/bin/env python3
"""Build small, browser-friendly aggregates from the supplied Olist star schema."""
import csv
import json
import math
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW_DATA = ROOT / "data" / "raw"
PROCESSED_DATA = ROOT / "data" / "processed"

def rows(name):
    with (RAW_DATA / name).open(newline="", encoding="utf-8") as handle:
        yield from csv.DictReader(handle)

def f(value):
    try:
        return float(value)
    except (TypeError, ValueError):
        return 0.0

def b(value):
    return str(value).lower() == "true"

customers = {}
state_region = {}
repeat = Counter()
for r in rows("dim_customer.csv"):
    customers[r["customer_id"]] = (r["customer_state"], r["customer_region"])
    state_region[r["customer_state"]] = r["customer_region"]
    repeat["repeat" if b(r["is_repeat_buyer"]) else "one_time"] += 1

products = {r["product_id"]: (r["category_label"], r["macro_department"]) for r in rows("dim_product.csv")}
sellers = {r["seller_id"]: (r["seller_city"], r["seller_state"]) for r in rows("dim_seller.csv")}

order_lookup = {}
monthly = defaultdict(lambda: defaultdict(float))
state_year = defaultdict(lambda: defaultdict(float))
delay_bands = defaultdict(Counter)
reviews_by_delay = defaultdict(lambda: defaultdict(float))
status_counts = Counter()
overall = defaultdict(float)

for r in rows("fact_orders.csv"):
    year = r["purchase_date_key"][:4]
    month = f"{year}-{r['purchase_date_key'][4:6]}"
    state, region = customers.get(r["customer_id"], ("NA", "Unknown"))
    gmv = f(r["total_order_gmv"]) if b(r["is_eligible_gmv"]) else 0
    delivered = b(r["is_delivered"])
    ontime = b(r["is_on_time_delivery"])
    review = f(r["review_score"])
    delay = f(r["delivery_delay_days"])
    order_lookup[r["order_id"]] = (year, state, gmv, delivered, ontime, review, delay)
    status_counts[r["order_status"]] += 1
    key = (year, month, state)
    m = monthly[key]
    m["gmv"] += gmv
    m["orders"] += 1
    m["delivered"] += delivered
    m["ontime"] += ontime
    m["reviews"] += review > 0
    m["review_sum"] += review
    m["delay_sum"] += delay if delivered else 0
    s = state_year[(year, state)]
    s["gmv"] += gmv
    s["orders"] += 1
    s["delivered"] += delivered
    s["ontime"] += ontime
    s["reviews"] += review > 0
    s["review_sum"] += review
    s["delay_sum"] += delay if delivered else 0
    s["freight"] += f(r["total_freight"])
    s["price"] += f(r["total_price"])
    if delivered:
        band = "Early 7d+" if delay <= -7 else "Early 1–6d" if delay < 0 else "On estimate" if delay < 1 else "Late 1–3d" if delay <= 3 else "Late 4–7d" if delay <= 7 else "Late 8d+"
        delay_bands[(year, state)][band] += 1
        if review:
            rb = reviews_by_delay[(year, state)][band]
            reviews_by_delay[(year, state)][band] = [rb[0] + review, rb[1] + 1] if isinstance(rb, list) else [review, 1]
    overall["gmv"] += gmv
    overall["orders"] += 1
    overall["delivered"] += delivered
    overall["ontime"] += ontime
    overall["review_sum"] += review
    overall["reviews"] += review > 0

category_year = defaultdict(lambda: defaultdict(float))
seller_perf = defaultdict(lambda: defaultdict(float))
for r in rows("fact_order_items.csv"):
    order = order_lookup.get(r["order_id"])
    if not order:
        continue
    year, state, _, delivered, ontime, review, _ = order
    category, department = products.get(r["product_id"], ("Other", "Other"))
    value = f(r["total_item_value"])
    c = category_year[(year, category)]
    c["gmv"] += value
    c["items"] += 1
    c["freight"] += f(r["freight_value"])
    c["department"] = department
    city, seller_state = sellers.get(r["seller_id"], ("Unknown", "NA"))
    sp = seller_perf[(r["seller_id"], year)]
    sp["gmv"] += value
    sp["orders"] += 1
    sp["delivered"] += delivered
    sp["ontime"] += ontime
    sp["review_sum"] += review
    sp["reviews"] += review > 0
    sp["city"] = city
    sp["state"] = seller_state

payments = defaultdict(lambda: defaultdict(float))
for r in rows("fact_order_payments.csv"):
    year = r["purchase_date_key"][:4]
    p = payments[(year, r["payment_type_label"])]
    p["value"] += f(r["payment_value"])
    p["count"] += 1
    p["installments"] += f(r["payment_installments"])

def round_values(record):
    return {k: round(v, 2) if isinstance(v, float) else v for k, v in record.items()}

monthly_out = []
for (year, month, state), v in monthly.items():
    monthly_out.append(round_values({
        "year": year, "month": month, "state": state, "region": state_region.get(state, "Unknown"),
        "gmv": v["gmv"], "orders": int(v["orders"]),
        "ontime": 100 * v["ontime"] / v["delivered"] if v["delivered"] else 0,
        "review": v["review_sum"] / v["reviews"] if v["reviews"] else 0,
        "delay": v["delay_sum"] / v["delivered"] if v["delivered"] else 0,
    }))

states_out = []
for (year, state), v in state_year.items():
    states_out.append(round_values({
        "year": year, "state": state, "region": state_region.get(state, "Unknown"),
        "gmv": v["gmv"], "orders": int(v["orders"]),
        "ontime": 100 * v["ontime"] / v["delivered"] if v["delivered"] else 0,
        "review": v["review_sum"] / v["reviews"] if v["reviews"] else 0,
        "delay": v["delay_sum"] / v["delivered"] if v["delivered"] else 0,
        "freightRatio": 100 * v["freight"] / v["price"] if v["price"] else 0,
    }))

delays_out = []
band_order = ["Early 7d+", "Early 1–6d", "On estimate", "Late 1–3d", "Late 4–7d", "Late 8d+"]
for (year, state), counts in delay_bands.items():
    for band in band_order:
        pair = reviews_by_delay[(year, state)].get(band, [0, 0])
        delays_out.append({"year": year, "state": state, "region": state_region.get(state, "Unknown"), "band": band, "count": counts[band], "review": round(pair[0] / pair[1], 2) if pair[1] else 0})

cats_out = [round_values({"year": y, "category": c, **v}) for (y, c), v in category_year.items()]
pay_out = [round_values({"year": y, "type": t, "value": v["value"], "count": int(v["count"]), "avgInstallments": v["installments"] / v["count"]}) for (y, t), v in payments.items()]

seller_rows = []
for (sid, year), v in seller_perf.items():
    if v["orders"] >= 20:
        seller_rows.append(round_values({
            "id": sid[:8], "year": year, "city": v["city"], "state": v["state"],
            "gmv": v["gmv"], "orders": int(v["orders"]),
            "ontime": 100 * v["ontime"] / v["delivered"] if v["delivered"] else 0,
            "review": v["review_sum"] / v["reviews"] if v["reviews"] else 0,
        }))
seller_rows.sort(key=lambda x: x["gmv"], reverse=True)

output = {
    "meta": {
        "generatedFrom": "Olist analytical star schema",
        "range": "Sep 2016 — Oct 2018",
        "states": sorted(state_region),
        "regions": sorted(set(state_region.values())),
        "stateRegions": state_region,
    },
    "overall": round_values({
        "gmv": overall["gmv"], "orders": int(overall["orders"]),
        "ontime": 100 * overall["ontime"] / overall["delivered"],
        "review": overall["review_sum"] / overall["reviews"],
        "repeatRate": 100 * repeat["repeat"] / sum(repeat.values()),
    }),
    "monthly": sorted(monthly_out, key=lambda x: (x["month"], x["state"])),
    "states": states_out,
    "categories": cats_out,
    "delays": delays_out,
    "payments": pay_out,
    "sellers": seller_rows[:400],
    "status": [{"name": k.title(), "value": v} for k, v in status_counts.most_common()],
}

target = PROCESSED_DATA / "dashboard.json"
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(json.dumps(output, separators=(",", ":")), encoding="utf-8")
print(f"Wrote {target.relative_to(ROOT)} ({target.stat().st_size / 1024:.0f} KB)")
