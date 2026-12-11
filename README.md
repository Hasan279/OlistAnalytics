# Olist Analytics

Interactive analytics dashboard for the Olist e-commerce dataset. It includes sales, product, geographic, delivery, customer, seller, payment, and late-delivery risk analysis.

## Run locally

Requirements:

- Node.js 22+
- Python 3.10+ if you want to rebuild the processed data and models

Install the frontend dependencies:

```bash
npm install
```

Start the local development server:

```bash
npm run dev
```

Open the URL printed by Vite in your browser.

## Rebuild data and models

The repository already includes the processed dashboard data. To rebuild it from the CSV files in `data/raw`:

```bash
python3 -m pip install -r requirements.txt
npm run data
```

This runs `etl.py`, updates `data/processed/dashboard.json`, and publishes the result to `public/data/dashboard.json`.

## Production build

```bash
npm run build
```

The static site is generated in `dist/`.

## Verify the submission

```bash
npm run check
```

This checks the Python pipeline files and creates a production frontend build.
