"""
Exporta los datos reales de SQLite, métricas de ML y figuras hacia web-react/public/
para que la aplicación web React funcione de forma estática en Firebase Hosting.
"""

import json
import shutil
import sqlite3
from pathlib import Path
import pandas as pd


ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = ROOT_DIR / "db" / "incidents.db"
METRICS_PATH = ROOT_DIR / "reports" / "metrics.json"
FIGURES_DIR = ROOT_DIR / "reports" / "figures"
QUERIES_PATH = ROOT_DIR / "db" / "queries.sql"

WEB_PUBLIC_DIR = ROOT_DIR / "web-react" / "public"
WEB_DATA_DIR = WEB_PUBLIC_DIR / "data"
WEB_FIGURES_DIR = WEB_PUBLIC_DIR / "figures"


def parse_sql_queries(sql_text: str) -> list[dict]:
    blocks = [b.strip() for b in sql_text.split(";") if b.strip()]
    parsed = []
    for i, block in enumerate(blocks, start=1):
        lines = block.splitlines()
        title = f"Consulta {i}"
        for line in lines:
            stripped = line.strip()
            if stripped.startswith("-- Q"):
                title = stripped.lstrip("- ").strip()
                break
        parsed.append({"id": f"Q{i}", "title": title, "sql": block + ";"})
    return parsed


def export_all() -> None:
    WEB_DATA_DIR.mkdir(parents=True, exist_ok=True)
    WEB_FIGURES_DIR.mkdir(parents=True, exist_ok=True)

    metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))

    sql_text = QUERIES_PATH.read_text(encoding="utf-8")
    queries = parse_sql_queries(sql_text)

    with sqlite3.connect(DB_PATH) as conn:
        for q in queries:
            df_res = pd.read_sql_query(q["sql"], conn)
            df_res = df_res.astype(object).where(pd.notnull(df_res), None)
            q["rows"] = df_res.to_dict(orient="records")
            q["columns"] = list(df_res.columns)

        sample_df = pd.read_sql_query(
            """
            SELECT incident_id, timestamp, attack_type, target_system, protocol,
                   source_country, financial_impact_usd, response_time_min,
                   failed_logins, detected_by, is_blocked, severity
            FROM incidents
            ORDER BY financial_impact_usd DESC
            LIMIT 60;
            """,
            conn,
        )
        sample_df = sample_df.astype(object).where(pd.notnull(sample_df), None)

    payload = {
        "metrics": metrics,
        "sql_queries": queries,
        "incidents_sample": sample_df.to_dict(orient="records"),
    }

    (WEB_DATA_DIR / "dashboard_data.json").write_text(
        json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False), encoding="utf-8"
    )

    for png in FIGURES_DIR.glob("*.png"):
        shutil.copy2(png, WEB_FIGURES_DIR / png.name)

    print(f"[OK] Datos exportados a {WEB_DATA_DIR / 'dashboard_data.json'}")
    print(f"[OK] Figuras copiadas a {WEB_FIGURES_DIR}")


if __name__ == "__main__":
    export_all()
