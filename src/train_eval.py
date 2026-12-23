"""
Etapas 3, 4, 5 y 6: EDA, limpieza, split 80/20, entrenamiento (Decision Tree, KNN, Naive Bayes),
evaluación, gráficos y exportación de modelo + métricas.
Proyecto Integrador UNSAAC — Análisis de Incidentes de Ciberseguridad.
"""

import json
from pathlib import Path
import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier


ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_CSV_PATH = ROOT_DIR / "data" / "raw" / "cybersecurity_incidents.csv"
PROCESSED_CSV_PATH = ROOT_DIR / "data" / "processed" / "cybersecurity_incidents_clean.csv"
MODEL_PATH = ROOT_DIR / "models" / "model.joblib"
METRICS_PATH = ROOT_DIR / "reports" / "metrics.json"
FIGURES_DIR = ROOT_DIR / "reports" / "figures"

SEVERITY_ORDER = ["Baja", "Media", "Alta", "Crítica"]
NUMERIC_FEATURES = [
    "bytes_transferred",
    "packets_count",
    "duration_sec",
    "failed_logins",
    "response_time_min",
    "financial_impact_usd",
    "is_blocked",
]
CATEGORICAL_FEATURES = [
    "attack_type",
    "target_system",
    "protocol",
    "source_country",
    "detected_by",
]
TARGET_COL = "severity"


def clean_dataset(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """Etapa 4: Elimina duplicados e imputa valores faltantes documentando los cambios."""
    initial_rows = len(df)
    nulls_before = {col: int(df[col].isna().sum()) for col in df.columns if df[col].isna().sum() > 0}

    df_clean = df.drop_duplicates().copy()
    duplicates_removed = initial_rows - len(df_clean)

    for col in ["bytes_transferred", "response_time_min", "packets_count", "duration_sec", "financial_impact_usd"]:
        if df_clean[col].isna().any():
            df_clean[col] = df_clean[col].fillna(df_clean[col].median())

    if df_clean["source_country"].isna().any():
        df_clean["source_country"] = df_clean["source_country"].fillna("Unknown")

    nulls_after = int(df_clean.isna().sum().sum())

    cleaning_summary = {
        "initial_rows": int(initial_rows),
        "duplicates_removed": int(duplicates_removed),
        "clean_rows": int(len(df_clean)),
        "nulls_before": nulls_before,
        "nulls_after": nulls_after,
    }
    return df_clean, cleaning_summary


def compute_descriptive_stats(df: pd.DataFrame) -> dict:
    """Etapa 3: Calcula medidas descriptivas (media, mediana, min, max, std, frecuencias)."""
    num_stats = {}
    for col in NUMERIC_FEATURES:
        if col == "is_blocked":
            continue
        series = df[col]
        num_stats[col] = {
            "mean": round(float(series.mean()), 2),
            "median": round(float(series.median()), 2),
            "min": round(float(series.min()), 2),
            "max": round(float(series.max()), 2),
            "std": round(float(series.std()), 2),
        }

    freq_attack = df["attack_type"].value_counts().to_dict()
    freq_severity = df["severity"].value_counts().reindex(SEVERITY_ORDER, fill_value=0).to_dict()

    return {
        "numeric_summary": num_stats,
        "attack_type_frequencies": {k: int(v) for k, v in freq_attack.items()},
        "severity_frequencies": {k: int(v) for k, v in freq_severity.items()},
        "blocked_rate_pct": round(float(df["is_blocked"].mean() * 100), 2),
    }


def generate_eda_figures(df: pd.DataFrame) -> None:
    """Etapa 3: Genera al menos 3 gráficos descriptivos explicativos en reports/figures/."""
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)
    sns.set_theme(style="whitegrid", palette="deep")

    # Gráfico 1: Distribución de tipos de ataque por severidad
    plt.figure(figsize=(10, 5.5))
    order = df["attack_type"].value_counts().index
    sns.countplot(
        data=df,
        x="attack_type",
        hue="severity",
        order=order,
        hue_order=SEVERITY_ORDER,
        palette="viridis",
    )
    plt.title("Distribución de Incidentes por Tipo de Ataque y Severidad", fontsize=13, fontweight="bold")
    plt.xlabel("Tipo de Ataque")
    plt.ylabel("Cantidad de Incidentes")
    plt.xticks(rotation=20)
    plt.legend(title="Severidad")
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "01_attack_type_distribution.png", dpi=150)
    plt.close()

    # Gráfico 2: Boxplot de impacto financiero por severidad (escala log)
    plt.figure(figsize=(9, 5.5))
    sns.boxplot(
        data=df,
        x="severity",
        y="financial_impact_usd",
        order=SEVERITY_ORDER,
        hue="severity",
        palette="magma",
        legend=False,
    )
    plt.yscale("log")
    plt.title("Impacto Financiero (USD) según Severidad del Incidente", fontsize=13, fontweight="bold")
    plt.xlabel("Severidad")
    plt.ylabel("Impacto Financiero (USD, escala log)")
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "02_impact_by_severity_boxplot.png", dpi=150)
    plt.close()

    # Gráfico 3: Matriz de correlación de variables numéricas
    plt.figure(figsize=(8.5, 6.5))
    corr_cols = [
        "bytes_transferred",
        "packets_count",
        "duration_sec",
        "failed_logins",
        "response_time_min",
        "financial_impact_usd",
        "is_blocked",
    ]
    corr = df[corr_cols].corr()
    sns.heatmap(corr, annot=True, fmt=".2f", cmap="coolwarm", center=0, square=True)
    plt.title("Matriz de Correlación de Variables Numéricas", fontsize=13, fontweight="bold")
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "03_correlation_heatmap.png", dpi=150)
    plt.close()


def plot_confusion_matrix(y_true, y_pred, model_name: str) -> None:
    """Guarda la matriz de confusión del mejor modelo."""
    cm = confusion_matrix(y_true, y_pred, labels=SEVERITY_ORDER)
    plt.figure(figsize=(7.5, 6))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap="Blues",
        xticklabels=SEVERITY_ORDER,
        yticklabels=SEVERITY_ORDER,
    )
    plt.title(f"Matriz de Confusión — {model_name} (Test 20%)", fontsize=13, fontweight="bold")
    plt.xlabel("Severidad Predicha")
    plt.ylabel("Severidad Real")
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "04_confusion_matrix_best_model.png", dpi=150)
    plt.close()


def run_pipeline() -> None:
    if not RAW_CSV_PATH.exists():
        raise FileNotFoundError(f"No se encontró {RAW_CSV_PATH}. Ejecuta primero generate_dataset.py")

    PROCESSED_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    METRICS_PATH.parent.mkdir(parents=True, exist_ok=True)
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)

    df_raw = pd.read_csv(RAW_CSV_PATH)
    df_clean, cleaning_summary = clean_dataset(df_raw)
    df_clean.to_csv(PROCESSED_CSV_PATH, index=False, encoding="utf-8")

    eda_stats = compute_descriptive_stats(df_clean)
    generate_eda_figures(df_clean)

    # Etapa 4: Split 80% entrenamiento / 20% prueba
    X = df_clean[NUMERIC_FEATURES + CATEGORICAL_FEATURES]
    y = df_clean[TARGET_COL]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "num",
                Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())]),
                NUMERIC_FEATURES,
            ),
            (
                "cat",
                Pipeline(
                    [
                        ("imputer", SimpleImputer(strategy="most_frequent")),
                        ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
                    ]
                ),
                CATEGORICAL_FEATURES,
            ),
        ]
    )

    # Etapa 5: Comparación de modelos base sugeridos en la rúbrica
    candidates = {
        "DecisionTree": DecisionTreeClassifier(max_depth=6, min_samples_leaf=10, random_state=42),
        "KNN": KNeighborsClassifier(n_neighbors=9),
        "NaiveBayes": GaussianNB(),
    }

    model_results = {}
    best_name = None
    best_acc = -1.0
    best_pipeline = None
    best_preds = None

    for name, estimator in candidates.items():
        pipe = Pipeline([("preprocessor", preprocessor), ("classifier", estimator)])
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)

        acc = float(accuracy_score(y_test, preds))
        f1_m = float(f1_score(y_test, preds, average="macro"))
        report = classification_report(
            y_test, preds, labels=SEVERITY_ORDER, output_dict=True, zero_division=0
        )

        model_results[name] = {
            "accuracy": round(acc, 4),
            "f1_macro": round(f1_m, 4),
            "classification_report": report,
        }

        if acc > best_acc:
            best_acc = acc
            best_name = name
            best_pipeline = pipe
            best_preds = preds

    plot_confusion_matrix(y_test, best_preds, best_name)

    # Guardar el mejor modelo junto con metadatos útiles para la app web
    artifact = {
        "model": best_pipeline,
        "best_model_name": best_name,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "classes": SEVERITY_ORDER,
        "categories": {col: sorted(df_clean[col].unique().tolist()) for col in CATEGORICAL_FEATURES},
    }
    joblib.dump(artifact, MODEL_PATH)

    # Ejemplos concretos de aciertos y errores (Etapa 6)
    eval_df = X_test.copy()
    eval_df["actual_severity"] = y_test.values
    eval_df["predicted_severity"] = best_preds
    eval_df["is_correct"] = eval_df["actual_severity"] == eval_df["predicted_severity"]

    correct_examples = (
        eval_df[eval_df["is_correct"]]
        .head(5)[["attack_type", "financial_impact_usd", "failed_logins", "is_blocked", "actual_severity", "predicted_severity"]]
        .to_dict(orient="records")
    )
    error_examples = (
        eval_df[~eval_df["is_correct"]]
        .head(5)[["attack_type", "financial_impact_usd", "failed_logins", "is_blocked", "actual_severity", "predicted_severity"]]
        .to_dict(orient="records")
    )

    metrics_payload = {
        "dataset": {
            "raw_path": str(RAW_CSV_PATH.relative_to(ROOT_DIR)),
            "processed_path": str(PROCESSED_CSV_PATH.relative_to(ROOT_DIR)),
            "train_size": int(len(X_train)),
            "test_size": int(len(X_test)),
        },
        "cleaning": cleaning_summary,
        "eda": eda_stats,
        "models": model_results,
        "best_model": best_name,
        "best_accuracy": round(best_acc, 4),
        "correct_examples": correct_examples,
        "error_examples": error_examples,
    }
    METRICS_PATH.write_text(json.dumps(metrics_payload, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"[OK] Limpieza: {cleaning_summary['initial_rows']} -> {cleaning_summary['clean_rows']} registros")
    print(f"[OK] Mejor modelo: {best_name} | Accuracy: {best_acc:.4f}")
    for name, res in model_results.items():
        print(f"   - {name}: accuracy={res['accuracy']:.4f}, f1_macro={res['f1_macro']:.4f}")
    print(f"[OK] Modelo guardado en {MODEL_PATH}")
    print(f"[OK] Métricas guardadas en {METRICS_PATH}")
    print(f"[OK] Figuras generadas en {FIGURES_DIR}")


if __name__ == "__main__":
    run_pipeline()
