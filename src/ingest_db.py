"""
Etapa 2: Ingesta del dataset CSV hacia SQLite y ejecución de consultas SQL con evidencia.
Proyecto Integrador UNSAAC — Análisis de Incidentes de Ciberseguridad.
"""

import sqlite3
from pathlib import Path
import pandas as pd


ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_CSV_PATH = ROOT_DIR / "data" / "raw" / "cybersecurity_incidents.csv"
DB_PATH = ROOT_DIR / "db" / "incidents.db"
QUERIES_PATH = ROOT_DIR / "db" / "queries.sql"
EVIDENCE_PATH = ROOT_DIR / "reports" / "sql_evidence.md"


def parse_sql_queries(sql_text: str) -> list[tuple[str, str]]:
    """Separa bloques SQL por punto y coma conservando el título del comentario inicial."""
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
        parsed.append((title, block + ";"))
    return parsed


def df_to_markdown(df: pd.DataFrame) -> str:
    """Convierte un DataFrame a tabla Markdown sin depender de paquetes externos."""
    headers = [str(c) for c in df.columns]
    lines = [
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join(["---"] * len(headers)) + " |",
    ]
    for _, row in df.iterrows():
        vals = [str(v) for v in row.tolist()]
        lines.append("| " + " | ".join(vals) + " |")
    return "\n".join(lines)


def run_ingestion() -> None:
    if not RAW_CSV_PATH.exists():
        raise FileNotFoundError(
            f"No se encontró {RAW_CSV_PATH}. Ejecuta primero: python src/generate_dataset.py"
        )

    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    EVIDENCE_PATH.parent.mkdir(parents=True, exist_ok=True)

    df = pd.read_csv(RAW_CSV_PATH)
    with sqlite3.connect(DB_PATH) as conn:
        df.to_sql("incidents", conn, if_exists="replace", index=False)
        print(f"[OK] Cargados {len(df)} registros en {DB_PATH} (tabla 'incidents').\n")

        sql_text = QUERIES_PATH.read_text(encoding="utf-8")
        queries = parse_sql_queries(sql_text)

        md_sections = [
            "# Evidencia de Consultas SQL — Etapa 2\n",
            f"Base de datos: `db/incidents.db` | Tabla: `incidents` | Registros cargados: **{len(df)}**\n",
        ]

        for title, query in queries:
            result_df = pd.read_sql_query(query, conn)
            print(f"=== {title} ===")
            print(result_df.to_string(index=False))
            print()

            md_sections.append(f"## {title}\n")
            md_sections.append(f"```sql\n{query}\n```\n")
            md_sections.append(df_to_markdown(result_df) + "\n")

    EVIDENCE_PATH.write_text("\n".join(md_sections), encoding="utf-8")
    print(f"[OK] Evidencia SQL guardada en {EVIDENCE_PATH}")


if __name__ == "__main__":
    run_ingestion()
