# Data layout

- `raw/` contains the source Olist analytical CSV tables. These files are inputs and are not modified by the ETL pipeline.
- `processed/dashboard.json` is the canonical browser-ready dataset produced by `etl.py`, including descriptive aggregates, observed customer cohorts, classifier metrics, exported decision trees, and KMeans segment profiles.

Run the complete pipeline from the repository root:

```bash
python3 -m pip install -r requirements.txt
python3 etl.py
```

The ETL script copies the processed dashboard artifact to `public/data/dashboard.json` so the static Vite application can serve it.
