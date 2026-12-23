"""
Generador reproducible del dataset sintético y anonimizado de incidentes de ciberseguridad.
Proyecto Integrador UNSAAC — Análisis de Incidentes de Ciberseguridad (Tema 4: Clasificación).
"""

from pathlib import Path
import numpy as np
import pandas as pd


ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_CSV_PATH = ROOT_DIR / "data" / "raw" / "cybersecurity_incidents.csv"


def generate_cybersecurity_dataset(n_samples: int = 2500, seed: int = 42) -> pd.DataFrame:
    """Genera un dataset realista de incidentes de ciberseguridad con nulos y duplicados controlados."""
    rng = np.random.default_rng(seed)

    attack_types = ["Phishing", "Malware", "DDoS", "Ransomware", "Brute Force", "SQL Injection"]
    attack_probs = [0.25, 0.22, 0.16, 0.11, 0.15, 0.11]

    target_systems = ["Web Server", "Database", "Email Gateway", "Cloud Storage", "Endpoint", "API Gateway"]
    protocols = ["HTTPS", "TCP", "UDP", "SMTP", "SSH", "DNS"]
    countries = ["US", "CN", "RU", "BR", "DE", "PE", "IN", "NL"]
    country_probs = [0.22, 0.18, 0.16, 0.11, 0.08, 0.09, 0.10, 0.06]
    detectors = ["SIEM", "Firewall", "IDS/IPS", "EDR", "User Report"]

    chosen_attacks = rng.choice(attack_types, size=n_samples, p=attack_probs)

    start_ts = pd.Timestamp("2025-01-01 00:00:00")
    random_minutes = rng.integers(0, 365 * 24 * 60, size=n_samples)
    timestamps = [start_ts + pd.Timedelta(minutes=int(m)) for m in random_minutes]

    rows = []
    for idx in range(n_samples):
        attack = chosen_attacks[idx]

        if attack == "Phishing":
            system = rng.choice(["Email Gateway", "Endpoint", "Cloud Storage"], p=[0.6, 0.3, 0.1])
            protocol = rng.choice(["SMTP", "HTTPS"], p=[0.65, 0.35])
            bytes_tx = rng.lognormal(mean=8.2, sigma=0.7)
            packets = int(rng.integers(15, 250))
            duration = rng.uniform(5, 180)
            failed_logins = int(rng.poisson(2.0))
            resp_time = rng.gamma(shape=3.0, scale=12.0)
            impact = rng.lognormal(mean=6.8, sigma=0.8)
            detector = rng.choice(detectors, p=[0.20, 0.10, 0.10, 0.25, 0.35])
            blocked = int(rng.random() < 0.72)
            base_risk = 1.4
        elif attack == "Malware":
            system = rng.choice(["Endpoint", "Web Server", "Cloud Storage"], p=[0.6, 0.2, 0.2])
            protocol = rng.choice(["TCP", "HTTPS", "DNS"], p=[0.4, 0.4, 0.2])
            bytes_tx = rng.lognormal(mean=10.0, sigma=0.8)
            packets = int(rng.integers(80, 1800))
            duration = rng.uniform(20, 600)
            failed_logins = int(rng.poisson(1.5))
            resp_time = rng.gamma(shape=4.0, scale=15.0)
            impact = rng.lognormal(mean=8.0, sigma=0.75)
            detector = rng.choice(detectors, p=[0.25, 0.15, 0.20, 0.35, 0.05])
            blocked = int(rng.random() < 0.68)
            base_risk = 2.4
        elif attack == "DDoS":
            system = rng.choice(["Web Server", "API Gateway"], p=[0.65, 0.35])
            protocol = rng.choice(["UDP", "TCP", "HTTPS"], p=[0.5, 0.3, 0.2])
            bytes_tx = rng.lognormal(mean=13.5, sigma=0.9)
            packets = int(rng.integers(5000, 120000))
            duration = rng.uniform(60, 2400)
            failed_logins = int(rng.poisson(0.3))
            resp_time = rng.gamma(shape=3.5, scale=10.0)
            impact = rng.lognormal(mean=8.5, sigma=0.7)
            detector = rng.choice(detectors, p=[0.25, 0.45, 0.25, 0.03, 0.02])
            blocked = int(rng.random() < 0.78)
            base_risk = 2.6
        elif attack == "Ransomware":
            system = rng.choice(["Endpoint", "Database", "Cloud Storage"], p=[0.45, 0.30, 0.25])
            protocol = rng.choice(["TCP", "HTTPS", "SSH"], p=[0.5, 0.35, 0.15])
            bytes_tx = rng.lognormal(mean=11.8, sigma=0.8)
            packets = int(rng.integers(400, 8000))
            duration = rng.uniform(120, 3600)
            failed_logins = int(rng.poisson(4.0))
            resp_time = rng.gamma(shape=5.5, scale=18.0)
            impact = rng.lognormal(mean=10.2, sigma=0.65)
            detector = rng.choice(detectors, p=[0.30, 0.10, 0.15, 0.40, 0.05])
            blocked = int(rng.random() < 0.48)
            base_risk = 3.7
        elif attack == "Brute Force":
            system = rng.choice(["SSH" if False else "API Gateway", "Web Server", "Database"], p=[0.4, 0.35, 0.25])
            protocol = rng.choice(["SSH", "HTTPS", "TCP"], p=[0.55, 0.30, 0.15])
            bytes_tx = rng.lognormal(mean=7.6, sigma=0.6)
            packets = int(rng.integers(120, 3000))
            duration = rng.uniform(30, 900)
            failed_logins = int(rng.integers(15, 220))
            resp_time = rng.gamma(shape=2.5, scale=10.0)
            impact = rng.lognormal(mean=6.5, sigma=0.7)
            detector = rng.choice(detectors, p=[0.40, 0.25, 0.25, 0.08, 0.02])
            blocked = int(rng.random() < 0.85)
            base_risk = 1.9
        else:  # SQL Injection
            system = rng.choice(["Database", "Web Server", "API Gateway"], p=[0.45, 0.35, 0.20])
            protocol = rng.choice(["HTTPS", "TCP"], p=[0.75, 0.25])
            bytes_tx = rng.lognormal(mean=9.1, sigma=0.75)
            packets = int(rng.integers(40, 900))
            duration = rng.uniform(10, 500)
            failed_logins = int(rng.poisson(3.0))
            resp_time = rng.gamma(shape=4.5, scale=14.0)
            impact = rng.lognormal(mean=9.3, sigma=0.75)
            detector = rng.choice(detectors, p=[0.30, 0.25, 0.35, 0.05, 0.05])
            blocked = int(rng.random() < 0.62)
            base_risk = 3.1

        # Puntuación de riesgo para determinar la severidad objetivo con ruido realista
        risk_score = (
            base_risk
            + 0.35 * np.log1p(bytes_tx / 5000.0)
            + 0.25 * (failed_logins / 50.0)
            + 0.45 * np.log1p(impact / 5000.0)
            + (0.55 if blocked == 0 else -0.25)
            + rng.normal(0.0, 0.42)
        )

        if risk_score < 2.2:
            severity = "Baja"
        elif risk_score < 3.2:
            severity = "Media"
        elif risk_score < 4.3:
            severity = "Alta"
        else:
            severity = "Crítica"

        rows.append(
            {
                "incident_id": f"INC-{idx + 1:04d}",
                "timestamp": timestamps[idx].strftime("%Y-%m-%d %H:%M:%S"),
                "attack_type": attack,
                "target_system": system,
                "protocol": protocol,
                "source_country": rng.choice(countries, p=country_probs),
                "bytes_transferred": round(float(bytes_tx), 2),
                "packets_count": packets,
                "duration_sec": round(float(duration), 2),
                "failed_logins": failed_logins,
                "response_time_min": round(float(resp_time), 2),
                "financial_impact_usd": round(float(impact), 2),
                "detected_by": detector,
                "is_blocked": blocked,
                "severity": severity,
            }
        )

    df = pd.DataFrame(rows)

    # Introducir ~2% de valores faltantes realistas en columnas clave para la Etapa 4 (Limpieza)
    n_null_bytes = int(0.02 * n_samples)
    n_null_resp = int(0.02 * n_samples)
    n_null_country = int(0.015 * n_samples)

    df.loc[rng.choice(df.index, size=n_null_bytes, replace=False), "bytes_transferred"] = np.nan
    df.loc[rng.choice(df.index, size=n_null_resp, replace=False), "response_time_min"] = np.nan
    df.loc[rng.choice(df.index, size=n_null_country, replace=False), "source_country"] = np.nan

    # Introducir 40 filas duplicadas exactas (~1.6%) para validar deduplicación
    duplicates = df.sample(n=40, random_state=seed)
    df = pd.concat([df, duplicates], ignore_index=True)
    df = df.sample(frac=1.0, random_state=seed).reset_index(drop=True)

    return df


def main() -> None:
    RAW_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    df = generate_cybersecurity_dataset(n_samples=2500, seed=42)
    df.to_csv(RAW_CSV_PATH, index=False, encoding="utf-8")
    print(f"[OK] Dataset generado en {RAW_CSV_PATH} ({len(df)} registros, {df.shape[1]} columnas)")


if __name__ == "__main__":
    main()
