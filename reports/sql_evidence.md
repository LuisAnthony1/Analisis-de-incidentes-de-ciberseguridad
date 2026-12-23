# Evidencia de Consultas SQL — Etapa 2

Base de datos: `db/incidents.db` | Tabla: `incidents` | Registros cargados: **2540**

## Q1: Conteo total de registros y rango temporal (COUNT)

```sql
-- Consultas SQL de análisis exploratorio y calidad de datos
-- Proyecto Integrador UNSAAC — Análisis de Incidentes de Ciberseguridad (Tema 4)

-- Q1: Conteo total de registros y rango temporal (COUNT)
SELECT
    COUNT(*) AS total_registros,
    COUNT(DISTINCT incident_id) AS incidentes_unicos,
    MIN(timestamp) AS fecha_inicio,
    MAX(timestamp) AS fecha_fin
FROM incidents;
```

| total_registros | incidentes_unicos | fecha_inicio | fecha_fin |
| --- | --- | --- | --- |
| 2540 | 2500 | 2025-01-01 00:00:00 | 2025-12-31 18:49:00 |

## Q2: Agrupación por categoría de ataque (GROUP BY)

```sql
-- Q2: Agrupación por categoría de ataque (GROUP BY)
SELECT
    attack_type AS tipo_ataque,
    COUNT(*) AS total_incidentes,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM incidents), 2) AS porcentaje
FROM incidents
GROUP BY attack_type
ORDER BY total_incidentes DESC;
```

| tipo_ataque | total_incidentes | porcentaje |
| --- | --- | --- |
| Phishing | 647 | 25.47 |
| Malware | 561 | 22.09 |
| DDoS | 403 | 15.87 |
| Brute Force | 399 | 15.71 |
| SQL Injection | 286 | 11.26 |
| Ransomware | 244 | 9.61 |

## Q3: Medidas agregadas por severidad (AVG, MIN, MAX)

```sql
-- Q3: Medidas agregadas por severidad (AVG, MIN, MAX)
SELECT
    severity AS severidad,
    COUNT(*) AS cantidad,
    ROUND(AVG(response_time_min), 2) AS tiempo_respuesta_prom_min,
    ROUND(AVG(financial_impact_usd), 2) AS impacto_financiero_prom_usd,
    ROUND(MAX(financial_impact_usd), 2) AS impacto_maximo_usd
FROM incidents
GROUP BY severity
ORDER BY impacto_financiero_prom_usd DESC;
```

| severidad | cantidad | tiempo_respuesta_prom_min | impacto_financiero_prom_usd | impacto_maximo_usd |
| --- | --- | --- | --- | --- |
| Crítica | 649 | 65.69 | 18848.92 | 194747.99 |
| Alta | 611 | 51.63 | 6740.96 | 61734.49 |
| Media | 624 | 41.76 | 2215.53 | 24916.76 |
| Baja | 656 | 35.73 | 1120.55 | 7616.76 |

## Q4: Filtro condicional (WHERE) — Incidentes críticos o altos no bloqueados

```sql
-- Q4: Filtro condicional (WHERE) — Incidentes críticos o altos no bloqueados
SELECT
    attack_type AS tipo_ataque,
    severity AS severidad,
    COUNT(*) AS incidentes_no_bloqueados,
    ROUND(AVG(financial_impact_usd), 2) AS impacto_prom_usd
FROM incidents
WHERE is_blocked = 0
  AND severity IN ('Alta', 'Crítica')
GROUP BY attack_type, severity
ORDER BY incidentes_no_bloqueados DESC;
```

| tipo_ataque | severidad | incidentes_no_bloqueados | impacto_prom_usd |
| --- | --- | --- | --- |
| Ransomware | Crítica | 131 | 33772.09 |
| Malware | Alta | 126 | 4207.14 |
| DDoS | Crítica | 103 | 6957.85 |
| SQL Injection | Crítica | 75 | 16782.8 |
| SQL Injection | Alta | 30 | 6965.58 |
| Malware | Crítica | 29 | 6713.01 |
| Brute Force | Alta | 25 | 943.82 |
| DDoS | Alta | 5 | 2837.8 |
| Phishing | Alta | 3 | 2907.25 |
| Brute Force | Crítica | 1 | 904.41 |

## Q5: Efectividad por herramienta de detección (GROUP BY + AVG)

```sql
-- Q5: Efectividad por herramienta de detección (GROUP BY + AVG)
SELECT
    detected_by AS herramienta_deteccion,
    COUNT(*) AS total_detectados,
    ROUND(AVG(is_blocked) * 100.0, 2) AS tasa_bloqueo_pct,
    ROUND(AVG(response_time_min), 2) AS tiempo_respuesta_prom_min
FROM incidents
GROUP BY detected_by
ORDER BY total_detectados DESC;
```

| herramienta_deteccion | total_detectados | tasa_bloqueo_pct | tiempo_respuesta_prom_min |
| --- | --- | --- | --- |
| SIEM | 679 | 68.63 | 50.8 |
| EDR | 536 | 65.3 | 57.2 |
| Firewall | 524 | 70.8 | 41.72 |
| IDS/IPS | 515 | 73.79 | 49.21 |
| User Report | 286 | 73.43 | 39.76 |

## Q6: Auditoría inicial de valores faltantes en columnas clave

```sql
-- Q6: Auditoría inicial de valores faltantes en columnas clave
SELECT
    SUM(CASE WHEN bytes_transferred IS NULL THEN 1 ELSE 0 END) AS nulos_bytes,
    SUM(CASE WHEN response_time_min IS NULL THEN 1 ELSE 0 END) AS nulos_tiempo_respuesta,
    SUM(CASE WHEN source_country IS NULL THEN 1 ELSE 0 END) AS nulos_pais_origen
FROM incidents;
```

| nulos_bytes | nulos_tiempo_respuesta | nulos_pais_origen |
| --- | --- | --- |
| 50 | 50 | 37 |
