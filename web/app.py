"""
CyberPulse IA — Dashboard interactivo y predictor de severidad de incidentes.
Conectado a db/incidents.db, models/model.joblib y reports/metrics.json.
"""

import json
import sqlite3
from pathlib import Path
import joblib
import pandas as pd
import streamlit as st


ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = ROOT_DIR / "db" / "incidents.db"
MODEL_PATH = ROOT_DIR / "models" / "model.joblib"
METRICS_PATH = ROOT_DIR / "reports" / "metrics.json"
FIGURES_DIR = ROOT_DIR / "reports" / "figures"

st.set_page_config(
    page_title="CyberPulse IA — Análisis de Incidentes",
    page_icon="🛡️",
    layout="wide",
)


@st.cache_resource
def load_model_artifact():
    return joblib.load(MODEL_PATH)


@st.cache_data
def load_metrics():
    return json.loads(METRICS_PATH.read_text(encoding="utf-8"))


@st.cache_data
def load_sql_data(query: str) -> pd.DataFrame:
    with sqlite3.connect(DB_PATH) as conn:
        return pd.read_sql_query(query, conn)


def main():
    st.title("🛡️ CyberPulse IA — Análisis y Clasificación de Incidentes de Ciberseguridad")
    st.caption("Proyecto Integrador UNSAAC • Pensamiento Computacional e Inteligencia Artificial (Tema 4)")

    if not DB_PATH.exists() or not MODEL_PATH.exists() or not METRICS_PATH.exists():
        st.error(
            "Faltan artefactos del pipeline. Ejecuta primero:\n"
            "`python src/generate_dataset.py`, `python src/ingest_db.py` y `python src/train_eval.py`."
        )
        return

    artifact = load_model_artifact()
    metrics = load_metrics()
    model = artifact["model"]

    # KPIs principales
    col1, col2, col3, col4 = st.columns(4)
    col1.metric("Registros limpios", f"{metrics['cleaning']['clean_rows']:,}")
    col2.metric("Tasa de bloqueo", f"{metrics['eda']['blocked_rate_pct']}%")
    col3.metric("Mejor modelo", metrics["best_model"])
    col4.metric("Accuracy (Test 20%)", f"{metrics['best_accuracy'] * 100:.2f}%")

    tab_pred, tab_sql, tab_eda, tab_ml = st.tabs(
        ["🔮 Predictor en Vivo", "🗄️ Explorador SQLite", "📊 Estadística y Gráficos", "🤖 Evaluación ML"]
    )

    with tab_pred:
        st.subheader("Clasificador de Severidad de Incidentes")
        st.write("Ingresa las características de un incidente para predecir su nivel de severidad (`Baja`, `Media`, `Alta`, `Crítica`).")

        c1, c2, c3 = st.columns(3)
        with c1:
            attack_type = st.selectbox("Tipo de ataque", artifact["categories"]["attack_type"])
            target_system = st.selectbox("Sistema objetivo", artifact["categories"]["target_system"])
            protocol = st.selectbox("Protocolo", artifact["categories"]["protocol"])
            source_country = st.selectbox("País de origen", artifact["categories"]["source_country"])
        with c2:
            detected_by = st.selectbox("Detectado por", artifact["categories"]["detected_by"])
            bytes_transferred = st.number_input("Bytes transferidos", min_value=100.0, value=18500.0, step=500.0)
            packets_count = st.number_input("Cantidad de paquetes", min_value=1, value=420, step=50)
            duration_sec = st.number_input("Duración (seg)", min_value=1.0, value=145.0, step=10.0)
        with c3:
            failed_logins = st.number_input("Intentos fallidos de login", min_value=0, value=3, step=1)
            response_time_min = st.number_input("Tiempo de respuesta (min)", min_value=1.0, value=45.0, step=5.0)
            financial_impact_usd = st.number_input("Impacto financiero estimado (USD)", min_value=50.0, value=3500.0, step=250.0)
            is_blocked = st.selectbox("¿Fue bloqueado?", options=[1, 0], format_func=lambda x: "Sí (1)" if x == 1 else "No (0)")

        if st.button("Predecir Severidad", type="primary"):
            sample = pd.DataFrame(
                [
                    {
                        "bytes_transferred": bytes_transferred,
                        "packets_count": packets_count,
                        "duration_sec": duration_sec,
                        "failed_logins": failed_logins,
                        "response_time_min": response_time_min,
                        "financial_impact_usd": financial_impact_usd,
                        "is_blocked": is_blocked,
                        "attack_type": attack_type,
                        "target_system": target_system,
                        "protocol": protocol,
                        "source_country": source_country,
                        "detected_by": detected_by,
                    }
                ]
            )
            pred = model.predict(sample)[0]
            st.success(f"**Severidad predicha:** `{pred}` (Modelo: `{artifact['best_model_name']}`)")

            if hasattr(model, "predict_proba"):
                probs = model.predict_proba(sample)[0]
                classes = model.classes_
                prob_df = pd.DataFrame({"Severidad": classes, "Probabilidad": probs}).sort_values(
                    "Probabilidad", ascending=False
                )
                st.dataframe(prob_df, use_container_width=True, hide_index=True)

    with tab_sql:
        st.subheader("Consultas en vivo sobre `db/incidents.db`")
        severity_filter = st.multiselect(
            "Filtrar por severidad",
            options=["Baja", "Media", "Alta", "Crítica"],
            default=["Alta", "Crítica"],
        )
        if severity_filter:
            placeholders = ",".join([f"'{s}'" for s in severity_filter])
            query = f"""
            SELECT incident_id, timestamp, attack_type, target_system,
                   financial_impact_usd, response_time_min, is_blocked, severity
            FROM incidents
            WHERE severity IN ({placeholders})
            ORDER BY financial_impact_usd DESC
            LIMIT 100;
            """
            df_sql = load_sql_data(query)
            st.dataframe(df_sql, use_container_width=True, hide_index=True)
        else:
            st.info("Selecciona al menos una severidad para consultar.")

    with tab_eda:
        st.subheader("Estadística Descriptiva y Visualizaciones")
        num_df = pd.DataFrame(metrics["eda"]["numeric_summary"]).T
        st.dataframe(num_df, use_container_width=True)

        fig_files = [
            ("01_attack_type_distribution.png", "Distribución por Tipo de Ataque y Severidad"),
            ("02_impact_by_severity_boxplot.png", "Impacto Financiero por Severidad"),
            ("03_correlation_heatmap.png", "Matriz de Correlación"),
        ]
        for fname, caption in fig_files:
            fpath = FIGURES_DIR / fname
            if fpath.exists():
                st.image(str(fpath), caption=caption, use_container_width=True)

    with tab_ml:
        st.subheader("Comparación de Modelos (Split 80/20)")
        comp_rows = [
            {"Modelo": name, "Accuracy": vals["accuracy"], "F1 Macro": vals["f1_macro"]}
            for name, vals in metrics["models"].items()
        ]
        st.dataframe(pd.DataFrame(comp_rows), use_container_width=True, hide_index=True)

        cm_path = FIGURES_DIR / "04_confusion_matrix_best_model.png"
        if cm_path.exists():
            st.image(str(cm_path), caption="Matriz de Confusión del Mejor Modelo", use_container_width=True)

        c_ok, c_err = st.columns(2)
        with c_ok:
            st.markdown("#### Ejemplos de Aciertos")
            st.dataframe(pd.DataFrame(metrics["correct_examples"]), use_container_width=True, hide_index=True)
        with c_err:
            st.markdown("#### Ejemplos de Errores")
            st.dataframe(pd.DataFrame(metrics["error_examples"]), use_container_width=True, hide_index=True)


if __name__ == "__main__":
    main()
