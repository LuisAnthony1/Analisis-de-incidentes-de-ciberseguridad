# Análisis y Clasificación de Incidentes de Ciberseguridad

Proyecto Integrador — **UNSAAC** (Pensamiento Computacional e Inteligencia Artificial)  
**Tema 4:** Análisis de incidentes de ciberseguridad (Clasificación).

- **Google Colab:** [Abrir notebook en Colab](https://colab.research.google.com/github/LuisAnthony1/Analisis-de-incidentes-de-ciberseguridad/blob/main/notebooks/01_pipeline.ipynb)
- **Repositorio:** [LuisAnthony1/Analisis-de-incidentes-de-ciberseguridad](https://github.com/LuisAnthony1/Analisis-de-incidentes-de-ciberseguridad)

## Arquitectura

```text
data/raw/*.csv
      │
      ▼
src/ingest_db.py  ──►  db/incidents.db (SQLite) + db/queries.sql
      │
      ▼
notebooks/01_pipeline.ipynb  (EDA, limpieza, split 80/20, scikit-learn)
      │
      ├──► models/model.joblib
      ├──► reports/metrics.json + reports/figures/*.png
      │
      ▼
web/  (Dashboard / demo conectada a SQLite + model.joblib)
```

## Estructura del repositorio

```text
Analisis-de-incidentes-de-ciberseguridad/
├── README.md
├── requirements.txt
├── data/
│   ├── raw/                  # CSV original (sintético/anonimizado, sin datos sensibles)
│   └── processed/            # CSV limpio tras Etapa 4
├── db/
│   ├── incidents.db          # Base de datos SQLite
│   └── queries.sql           # Consultas SQL: COUNT, GROUP BY, AVG, WHERE
├── src/
│   ├── generate_dataset.py   # Generador reproducible del dataset (seed=42)
│   ├── ingest_db.py          # Carga CSV -> SQLite y ejecuta queries.sql
│   └── train_eval.py         # Pipeline reproducible (EDA, limpieza, split 80/20, ML)
├── notebooks/
│   └── 01_pipeline.ipynb     # Etapas 1 a 6 (diccionario, SQL, EDA, ML, errores)
├── models/
│   └── model.joblib          # Modelo entrenado (Árbol de Decisión / KNN / Naive Bayes)
├── reports/
│   ├── metrics.json          # Métricas de evaluación y ejemplos de aciertos/errores
│   ├── sql_evidence.md       # Evidencia de resultados de las consultas SQL
│   └── figures/              # Gráficos estadísticos y matriz de confusión (.png)
└── web/
    └── app.py                # Demo interactiva (Streamlit) conectada a SQLite + model.joblib
```

## Base de datos / Dataset

El proyecto utiliza un **dataset sintético y anonimizado** de incidentes de ciberseguridad (`data/raw/cybersecurity_incidents.csv`, **2,540 registros**, licencia abierta MIT para fines académicos), diseñado con distribuciones realistas inspiradas en métricas de tráfico e incidentes públicos (como UNSW-NB15 y Cybersecurity Incident Dataset):

* **Objetivo de clasificación (`severity`):** `Baja`, `Media`, `Alta`, `Crítica` (o clasificación de tipo de incidente `attack_type`). En el pipeline principal clasificamos la **severidad del incidente (`severity`)** a partir de sus características técnicas y operativas.
* **Referencias de datasets públicos equivalentes:**
  * **UNSW-NB15** (Kaggle: `mrwellsdavid/unsw-nb15` / `dhoogla/unswnb15`)
  * **Cybersecurity Incident Dataset** (Kaggle: `mustafahabeeb90/cybersecurity-incident-dataset`)
  * **Cyberattacks Detection** (Kaggle: `lastman0800/cyberattacks-detection`)

## Ejecución rápida

```bash
python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 1. Generar dataset (si se desea regenerar) e ingestar a SQLite
python src/generate_dataset.py
python src/ingest_db.py

# 2. Ejecutar pipeline completo de EDA, limpieza, entrenamiento y evaluación
python src/train_eval.py

# 3. Abrir notebook (local o en Google Colab)
jupyter lab notebooks/01_pipeline.ipynb

# 4. Iniciar aplicación web Streamlit
streamlit run web/app.py
```

## Checklist mínimo de rúbrica en código

* **Etapa 1 (Datos):** Dataset público/sintético anonimizado, fuente/licencia, diccionario de datos y detección de nulos/duplicados.
* **Etapa 2 (BD/SQL):** `COUNT(*)`, `GROUP BY` por categoría, `AVG(...)`, filtro `WHERE` + evidencias en `reports/sql_evidence.md`.
* **Etapa 3 (EDA):** Media, mediana, mín/máx, desviación estándar, frecuencias + ≥ 3 gráficos explicados en `reports/figures/`.
* **Etapa 4–6 (ML):** Limpieza, split `80/20`, `scikit-learn` (comparación Árbol de Decisión / KNN / Naive Bayes), accuracy, matriz de confusión, ejemplos de aciertos/errores, límites y sesgos.
* **Informe:** En paralelo en Word/PDF compartido, citando dataset, resultados SQL y código.
