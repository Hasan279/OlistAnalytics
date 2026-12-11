#!/usr/bin/env python3
"""Train reproducible sklearn models and add their outputs to dashboard.json."""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    silhouette_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[1]
RAW_DATA = ROOT / "data" / "raw"
PROCESSED_DATA = ROOT / "data" / "processed"
RANDOM_STATE = 42


def rounded(value: float, digits: int = 4) -> float:
    return round(float(value), digits)


def load_order_features() -> pd.DataFrame:
    orders = pd.read_csv(
        RAW_DATA / "fact_orders.csv",
        usecols=[
            "order_id",
            "customer_id",
            "order_purchase_timestamp",
            "is_delivered",
            "has_timestamp_anomaly",
            "is_eligible_gmv",
            "is_late_delivery",
            "total_order_gmv",
            "total_freight",
            "avg_seller_customer_distance_km",
        ],
    )
    items = pd.read_csv(
        RAW_DATA / "fact_order_items.csv",
        usecols=["order_id", "product_id"],
    )
    products = pd.read_csv(
        RAW_DATA / "dim_product.csv",
        usecols=["product_id", "product_weight_g"],
    )
    item_weights = (
        items.merge(products, on="product_id", how="left")
        .groupby("order_id", as_index=False)["product_weight_g"]
        .sum(min_count=1)
        .rename(columns={"product_weight_g": "package_weight_g"})
    )
    orders = orders.merge(item_weights, on="order_id", how="left")
    orders["order_purchase_timestamp"] = pd.to_datetime(
        orders["order_purchase_timestamp"], errors="coerce"
    )
    return orders


def classifier_matrix(frame: pd.DataFrame) -> tuple[np.ndarray, list[dict]]:
    month = frame["order_purchase_timestamp"].dt.month.astype(float)
    definitions = [
        {
            "key": "distance",
            "label": "Distance",
            "unit": "km",
            "transform": "log1p",
            "values": np.log1p(frame["avg_seller_customer_distance_km"].clip(lower=0)),
        },
        {
            "key": "freight",
            "label": "Freight value",
            "unit": "BRL",
            "transform": "log1p",
            "values": np.log1p(frame["total_freight"].clip(lower=0)),
        },
        {
            "key": "weight",
            "label": "Package weight",
            "unit": "g",
            "transform": "log1p",
            "values": np.log1p(frame["package_weight_g"].clip(lower=0)),
        },
        {
            "key": "monthSin",
            "label": "Month (seasonal sine)",
            "unit": "",
            "transform": "month_sin",
            "values": np.sin(2 * np.pi * month / 12),
        },
        {
            "key": "monthCos",
            "label": "Month (seasonal cosine)",
            "unit": "",
            "transform": "month_cos",
            "values": np.cos(2 * np.pi * month / 12),
        },
    ]
    return np.column_stack([item.pop("values").to_numpy() for item in definitions]), definitions


def train_delivery_classifier(orders: pd.DataFrame) -> dict:
    model_rows = orders[
        orders["is_delivered"].eq(True)
        & orders["has_timestamp_anomaly"].eq(False)
    ].dropna(
        subset=[
            "order_purchase_timestamp",
            "is_late_delivery",
            "total_freight",
            "avg_seller_customer_distance_km",
            "package_weight_g",
        ]
    )

    train, test = train_test_split(
        model_rows,
        test_size=0.2,
        stratify=model_rows["is_late_delivery"],
        random_state=RANDOM_STATE,
    )
    x_train, definitions = classifier_matrix(train)
    x_test, _ = classifier_matrix(test)
    y_train = train["is_late_delivery"].astype(int).to_numpy()
    y_test = test["is_late_delivery"].astype(int).to_numpy()

    classifier = RandomForestClassifier(
        n_estimators=80,
        max_depth=9,
        min_samples_leaf=80,
        n_jobs=-1,
        random_state=RANDOM_STATE,
    )
    classifier.fit(x_train, y_train)

    train_probabilities = classifier.predict_proba(x_train)[:, 1]
    thresholds = np.linspace(0.05, 0.5, 91)
    threshold = max(
        thresholds,
        key=lambda candidate: f1_score(
            y_train, train_probabilities >= candidate, zero_division=0
        ),
    )
    probabilities = classifier.predict_proba(x_test)[:, 1]
    predictions = probabilities >= threshold

    features = [
        {**definition, "importance": rounded(classifier.feature_importances_[index], 8)}
        for index, definition in enumerate(definitions)
    ]
    trees = []
    for estimator in classifier.estimators_:
        tree = estimator.tree_
        trees.append(
            {
                "l": tree.children_left.tolist(),
                "r": tree.children_right.tolist(),
                "f": tree.feature.tolist(),
                "t": [rounded(value, 6) for value in tree.threshold],
                "p": [
                    rounded(values[0][1] / values[0].sum(), 6)
                    if values[0].sum()
                    else 0
                    for values in tree.value
                ],
            }
        )

    return {
        "modelType": "RandomForestClassifier",
        "validation": "Stratified 80/20 holdout",
        "randomState": RANDOM_STATE,
        "sampleSize": int(len(model_rows)),
        "testSize": int(len(test)),
        "lateRate": rounded(model_rows["is_late_delivery"].mean()),
        "threshold": rounded(threshold),
        "metrics": {
            "rocAuc": rounded(roc_auc_score(y_test, probabilities)),
            "prAuc": rounded(average_precision_score(y_test, probabilities)),
            "accuracy": rounded(accuracy_score(y_test, predictions)),
            "precision": rounded(precision_score(y_test, predictions, zero_division=0)),
            "recall": rounded(recall_score(y_test, predictions, zero_division=0)),
            "f1": rounded(f1_score(y_test, predictions, zero_division=0)),
        },
        "features": features,
        "trees": trees,
        "ranges": {
            "distance": [0, 2500],
            "freight": [0, 150],
            "weight": [100, 30000],
        },
    }


def customer_features(orders: pd.DataFrame) -> pd.DataFrame:
    customers = pd.read_csv(
        RAW_DATA / "dim_customer.csv",
        usecols=["customer_id", "customer_unique_id"],
    )
    eligible = orders[
        orders["is_eligible_gmv"].eq(True)
        & orders["order_purchase_timestamp"].notna()
    ].merge(customers, on="customer_id", how="inner")
    reference_date = eligible["order_purchase_timestamp"].max().normalize() + pd.offsets.Day()
    return (
        eligible.groupby("customer_unique_id")
        .agg(
            last_purchase=("order_purchase_timestamp", "max"),
            frequency=("order_id", "nunique"),
            monetary=("total_order_gmv", "sum"),
        )
        .assign(recency=lambda frame: (reference_date - frame["last_purchase"]).dt.days)
        .reset_index()
    )


def train_customer_clusters(features: pd.DataFrame) -> dict:
    matrix = np.column_stack(
        [
            np.log1p(features["recency"].clip(lower=0)),
            np.log1p(features["frequency"].clip(lower=1)),
            np.log1p(features["monetary"].clip(lower=0)),
        ]
    )
    scaler = StandardScaler()
    scaled = scaler.fit_transform(matrix)
    model = KMeans(n_clusters=4, n_init=20, random_state=RANDOM_STATE)
    features = features.copy()
    features["cluster"] = model.fit_predict(scaled)

    sample_size = min(10000, len(features))
    rng = np.random.default_rng(RANDOM_STATE)
    sample_indices = rng.choice(len(features), sample_size, replace=False)
    silhouette = silhouette_score(scaled[sample_indices], features["cluster"].to_numpy()[sample_indices])

    profiles = (
        features.groupby("cluster")
        .agg(
            customers=("customer_unique_id", "nunique"),
            recency=("recency", "mean"),
            frequency=("frequency", "mean"),
            monetary=("monetary", "mean"),
        )
        .reset_index()
    )
    profiles["score"] = (
        -profiles["recency"].rank(pct=True)
        + profiles["frequency"].rank(pct=True)
        + profiles["monetary"].rank(pct=True)
    )
    champion = int(profiles.loc[profiles["score"].idxmax(), "cluster"])
    remaining = profiles[profiles["cluster"].ne(champion)]
    at_risk = int(remaining.loc[remaining["recency"].idxmax(), "cluster"])
    remaining_ids = (
        remaining[remaining["cluster"].ne(at_risk)]
        .sort_values("monetary", ascending=False)["cluster"]
        .astype(int)
        .tolist()
    )
    names = {
        champion: "Champions",
        at_risk: "At risk",
        remaining_ids[0]: "Established value",
        remaining_ids[1]: "Emerging customers",
    }
    total = profiles["customers"].sum()
    profile_output = []
    for row in profiles.sort_values("monetary", ascending=False).itertuples():
        profile_output.append(
            {
                "id": int(row.cluster),
                "name": names[int(row.cluster)],
                "customers": int(row.customers),
                "share": rounded(100 * row.customers / total, 2),
                "avgRecencyDays": rounded(row.recency, 1),
                "avgOrders": rounded(row.frequency, 2),
                "avgValue": rounded(row.monetary, 2),
            }
        )

    return {
        "modelType": "KMeans",
        "randomState": RANDOM_STATE,
        "sampleSize": int(len(features)),
        "clusters": 4,
        "silhouette": rounded(silhouette),
        "features": ["log1p(recency_days)", "log1p(order_frequency)", "log1p(customer_gmv)"],
        "profiles": profile_output,
    }


def build_real_cohorts(orders: pd.DataFrame) -> list[dict]:
    customers = pd.read_csv(
        RAW_DATA / "dim_customer.csv",
        usecols=["customer_id", "customer_unique_id"],
    )
    purchases = orders[
        orders["is_eligible_gmv"].eq(True)
        & orders["order_purchase_timestamp"].notna()
    ][["customer_id", "order_purchase_timestamp"]].merge(
        customers, on="customer_id", how="inner"
    )
    purchases["orderMonth"] = purchases["order_purchase_timestamp"].dt.to_period("M")
    purchases["cohortMonth"] = purchases.groupby("customer_unique_id")["orderMonth"].transform("min")
    purchases["period"] = (
        (purchases["orderMonth"].dt.year - purchases["cohortMonth"].dt.year) * 12
        + purchases["orderMonth"].dt.month
        - purchases["cohortMonth"].dt.month
    )
    counts = (
        purchases.groupby(["cohortMonth", "period"])["customer_unique_id"]
        .nunique()
        .unstack(fill_value=0)
    )
    cohort_sizes = counts[0]
    retention = counts.div(cohort_sizes, axis=0) * 100

    # Use the latest nine cohorts with at least one observable follow-up month.
    eligible_cohorts = retention.index[:-1][-9:]
    output = []
    latest_month = purchases["orderMonth"].max()
    for cohort in eligible_cohorts:
        observable = latest_month.ordinal - cohort.ordinal
        values = [
            rounded(retention.loc[cohort, period], 1)
            if period in retention.columns and period <= observable
            else None
            for period in range(9)
        ]
        output.append(
            {
                "cohort": cohort.strftime("%b '%y"),
                "customers": int(cohort_sizes.loc[cohort]),
                "values": values,
            }
        )
    return output


def main() -> None:
    target = PROCESSED_DATA / "dashboard.json"
    if not target.exists():
        raise SystemExit("Run scripts/build_dashboard_data.py before training models.")

    orders = load_order_features()
    customers = customer_features(orders)
    dashboard = json.loads(target.read_text(encoding="utf-8"))
    dashboard["ml"] = {
        "deliveryRisk": train_delivery_classifier(orders),
        "customerSegmentation": train_customer_clusters(customers),
    }
    dashboard["cohorts"] = build_real_cohorts(orders)
    target.write_text(json.dumps(dashboard, separators=(",", ":")), encoding="utf-8")
    print(
        "Trained RandomForestClassifier and KMeans; "
        f"updated {target.relative_to(ROOT)} ({target.stat().st_size / 1024:.0f} KB)"
    )


if __name__ == "__main__":
    main()
