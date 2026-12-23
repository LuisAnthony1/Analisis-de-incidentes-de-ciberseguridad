-- Consultas SQL de análisis exploratorio y calidad de datos
-- Proyecto Integrador UNSAAC — Análisis de Incidentes de Ciberseguridad (Tema 4)

-- Q1: Conteo total de registros y rango temporal (COUNT)
SELECT
    COUNT(*) AS total_registros,
    COUNT(DISTINCT incident_id) AS incidentes_unicos,
    MIN(timestamp) AS fecha_inicio,
    MAX(timestamp) AS fecha_fin
FROM incidents;

-- Q2: Agrupación por categoría de ataque (GROUP BY)
SELECT
    attack_type AS tipo_ataque,
    COUNT(*) AS total_incidentes,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM incidents), 2) AS porcentaje
FROM incidents
GROUP BY attack_type
ORDER BY total_incidentes DESC;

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

-- Q5: Efectividad por herramienta de detección (GROUP BY + AVG)
SELECT
    detected_by AS herramienta_deteccion,
    COUNT(*) AS total_detectados,
    ROUND(AVG(is_blocked) * 100.0, 2) AS tasa_bloqueo_pct,
    ROUND(AVG(response_time_min), 2) AS tiempo_respuesta_prom_min
FROM incidents
GROUP BY detected_by
ORDER BY total_detectados DESC;

-- Q6: Auditoría inicial de valores faltantes en columnas clave
SELECT
    SUM(CASE WHEN bytes_transferred IS NULL THEN 1 ELSE 0 END) AS nulos_bytes,
    SUM(CASE WHEN response_time_min IS NULL THEN 1 ELSE 0 END) AS nulos_tiempo_respuesta,
    SUM(CASE WHEN source_country IS NULL THEN 1 ELSE 0 END) AS nulos_pais_origen
FROM incidents;
