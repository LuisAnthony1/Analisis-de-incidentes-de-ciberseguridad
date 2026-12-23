import { useEffect, useMemo, useState } from 'react'
import {
  Shield,
  Database,
  BarChart3,
  Brain,
  SlidersHorizontal,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

const TABS = [
  { id: 'overview', label: 'Inicio', icon: Shield },
  { id: 'sql', label: 'Datos y SQL', icon: Database },
  { id: 'eda', label: 'Estadística y Gráficos', icon: BarChart3 },
  { id: 'ml', label: 'Modelo de IA y Ética', icon: Brain },
  { id: 'simulator', label: 'Simulador', icon: SlidersHorizontal },
]

const SQL_EXPLANATIONS = {
  Q1: 'Cuenta el total de registros cargados y verifica cuántos identificadores únicos existen, además del rango de fechas del historial.',
  Q2: 'Agrupa los incidentes por tipo de ataque para identificar cuáles ocurren con mayor frecuencia y qué porcentaje representan.',
  Q3: 'Calcula el tiempo promedio de respuesta y el impacto económico promedio según el nivel de severidad.',
  Q4: 'Filtra únicamente los incidentes graves (Alta o Crítica) que no fueron bloqueados automáticamente.',
  Q5: 'Evalúa cuántas alertas detectó cada herramienta de seguridad y qué porcentaje logró bloquear.',
  Q6: 'Audita la calidad inicial de los datos contando cuántos valores vacíos había antes de la limpieza.',
}

const PRESETS = [
  {
    name: 'Ransomware crítico sin bloqueo',
    values: {
      attack_type: 'Ransomware',
      financial_impact_usd: 35000,
      bytes_transferred: 180000,
      failed_logins: 6,
      is_blocked: 0,
    },
  },
  {
    name: 'Phishing leve bloqueado',
    values: {
      attack_type: 'Phishing',
      financial_impact_usd: 450,
      bytes_transferred: 3200,
      failed_logins: 1,
      is_blocked: 1,
    },
  },
  {
    name: 'Ataque DDoS masivo',
    values: {
      attack_type: 'DDoS',
      financial_impact_usd: 11500,
      bytes_transferred: 950000,
      failed_logins: 0,
      is_blocked: 0,
    },
  },
  {
    name: 'Fuerza bruta bloqueada',
    values: {
      attack_type: 'Brute Force',
      financial_impact_usd: 900,
      bytes_transferred: 2400,
      failed_logins: 140,
      is_blocked: 1,
    },
  },
]

function predictSeverityClient(form) {
  const baseMap = {
    Phishing: 1.4,
    'Brute Force': 1.9,
    Malware: 2.4,
    DDoS: 2.6,
    'SQL Injection': 3.1,
    Ransomware: 3.7,
  }
  const base = baseMap[form.attack_type] ?? 2.2
  const bytesScore = 0.35 * Math.log1p(Number(form.bytes_transferred) / 5000)
  const loginsScore = 0.25 * (Number(form.failed_logins) / 50)
  const impactScore = 0.45 * Math.log1p(Number(form.financial_impact_usd) / 5000)
  const blockScore = Number(form.is_blocked) === 0 ? 0.55 : -0.25

  const total = base + bytesScore + loginsScore + impactScore + blockScore

  let severity = 'Baja'
  if (total >= 4.3) severity = 'Crítica'
  else if (total >= 3.2) severity = 'Alta'
  else if (total >= 2.2) severity = 'Media'

  const reasons = [
    `El tipo de ataque "${form.attack_type}" parte de un riesgo base de ${base.toFixed(2)}.`,
  ]
  if (Number(form.financial_impact_usd) >= 10000) {
    reasons.push(
      `El impacto económico estimado ($${Number(form.financial_impact_usd).toLocaleString()} USD) eleva la prioridad del caso.`
    )
  }
  if (Number(form.is_blocked) === 0) {
    reasons.push('El incidente no fue bloqueado automáticamente, lo que incrementa el riesgo (+0.55).')
  } else {
    reasons.push('Las defensas bloquearon el intento automáticamente, reduciendo el riesgo inmediato (-0.25).')
  }
  if (Number(form.failed_logins) >= 50) {
    reasons.push(`Registra ${form.failed_logins} intentos fallidos de acceso, patrón típico de intrusión activa.`)
  }

  return { severity, score: total.toFixed(2), reasons }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('overview')
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [selectedQueryId, setSelectedQueryId] = useState('Q1')
  const [form, setForm] = useState(PRESETS[0].values)

  useEffect(() => {
    fetch('/data/dashboard_data.json')
      .then((res) => {
        if (!res.ok) throw new Error('No se pudo cargar /data/dashboard_data.json')
        return res.json()
      })
      .then((json) => {
        setData(json)
        if (json.sql_queries?.length) {
          setSelectedQueryId(json.sql_queries[0].id)
        }
      })
      .catch((err) => setError(err.message))
  }, [])

  const prediction = useMemo(() => predictSeverityClient(form), [form])

  if (error) {
    return (
      <div className="page">
        <div className="surface">
          <h2 className="section-heading">Error al cargar los datos</h2>
          <p className="section-sub">{error}</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="page">
        <div className="surface">Cargando datos de Análisis de Incidentes de Ciberseguridad...</div>
      </div>
    )
  }

  const { metrics, sql_queries: sqlQueries } = data
  const activeQuery = sqlQueries.find((q) => q.id === selectedQueryId) || sqlQueries[0]

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark">
              <Shield size={17} />
            </span>
            <span>Análisis de Incidentes de Ciberseguridad</span>
          </div>

          <nav className="nav-tabs" aria-label="Navegación principal">
            {TABS.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      <main className="page">
        {activeTab === 'overview' && (
          <>
            <section className="hero">
              <div>
                <h1>Clasificación inteligente de incidentes de ciberseguridad</h1>
                <p className="hero-lead">
                  Proyecto Integrador de la UNSAAC (Pensamiento Computacional e Inteligencia
                  Artificial). Muestra cómo un conjunto de alertas técnicas se organiza en SQLite, se
                  analiza con estadística descriptiva en Python y alimenta un modelo de Machine
                  Learning capaz de priorizar ataques según su severidad: Baja, Media, Alta o Crítica.
                </p>
                <div className="hero-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setActiveTab('simulator')}
                  >
                    Probar simulador
                    <ArrowRight size={16} />
                  </button>
                  <a
                    className="btn-secondary"
                    href="https://colab.research.google.com/github/LuisAnthony1/Analisis-de-incidentes-de-ciberseguridad/blob/main/notebooks/01_pipeline.ipynb"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Abrir Notebook en Colab
                    <ExternalLink size={15} />
                  </a>
                </div>
              </div>

              <aside className="ledger-panel" aria-label="Resumen cuantitativo del proyecto">
                <div className="ledger-title">Resumen del pipeline ejecutado</div>
                <div className="ledger-row">
                  <span className="ledger-key">Registros limpios</span>
                  <span className="ledger-val">
                    {metrics.cleaning.clean_rows.toLocaleString()} de{' '}
                    {metrics.cleaning.initial_rows.toLocaleString()}
                  </span>
                </div>
                <div className="ledger-row">
                  <span className="ledger-key">Tasa de bloqueo automático</span>
                  <span className="ledger-val">{metrics.eda.blocked_rate_pct}%</span>
                </div>
                <div className="ledger-row">
                  <span className="ledger-key">Mejor modelo (split 80/20)</span>
                  <span className="ledger-val">{metrics.best_model}</span>
                </div>
                <div className="ledger-row">
                  <span className="ledger-key">Exactitud en prueba</span>
                  <span className="ledger-val">{(metrics.best_accuracy * 100).toFixed(2)}%</span>
                </div>
              </aside>
            </section>

            <section className="section-block">
              <h2 className="section-heading">¿Por qué es necesario este sistema?</h2>
              <p className="section-sub">
                En una red empresarial ocurren cientos de eventos diarios: correos de Phishing,
                intentos de Fuerza Bruta, Malware o Ransomware. Si todos se atienden por orden de
                llegada, un ataque crítico puede pasar horas sin contención. El objetivo de este
                proyecto es responder con datos qué eventos requieren atención inmediata.
              </p>

              <div className="sequence-strip">
                <div className="sequence-item">
                  <span className="seq-index">01 · Estadística</span>
                  <h3>Comprender</h3>
                  <p>Medimos promedios, medianas y correlaciones para entender el comportamiento de cada ataque.</p>
                </div>
                <div className="sequence-item">
                  <span className="seq-index">02 · Base de Datos</span>
                  <h3>Organizar</h3>
                  <p>Importamos los registros a SQLite y respondemos preguntas clave con consultas SQL.</p>
                </div>
                <div className="sequence-item">
                  <span className="seq-index">03 · Python</span>
                  <h3>Limpiar</h3>
                  <p>Eliminamos {metrics.cleaning.duplicates_removed} duplicados e imputamos valores vacíos.</p>
                </div>
                <div className="sequence-item">
                  <span className="seq-index">04 · Machine Learning</span>
                  <h3>Aprender</h3>
                  <p>Entrenamos Decision Tree, KNN y Naive Bayes con el 80% de los casos históricos.</p>
                </div>
                <div className="sequence-item">
                  <span className="seq-index">05 · IA Aplicada</span>
                  <h3>Priorizar</h3>
                  <p>Clasificamos incidentes nuevos para apoyar el triaje del analista humano.</p>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'sql' && (
          <>
            <section className="surface">
              <h2 className="section-heading">Etapa 1 y 4: Limpieza y calidad de datos</h2>
              <p className="section-sub">
                El archivo original <code>data/raw/cybersecurity_incidents.csv</code> contenía{' '}
                <strong>{metrics.cleaning.initial_rows.toLocaleString()} registros</strong>. Durante
                la auditoría detectamos <strong>{metrics.cleaning.duplicates_removed} filas duplicadas</strong>{' '}
                y valores faltantes en tres columnas (<code>bytes_transferred</code>,{' '}
                <code>response_time_min</code> y <code>source_country</code>).
              </p>
              <div className="notice">
                <strong>Solución aplicada:</strong> Eliminamos los duplicados exactos (dejando{' '}
                <strong>{metrics.cleaning.clean_rows.toLocaleString()} registros válidos</strong>),
                completamos los campos numéricos con la mediana para evitar sesgos por valores
                extremos y asignamos <code>Unknown</code> a los países sin registro.
              </div>
            </section>

            <section className="surface">
              <h2 className="section-heading">Etapa 2: Consultas SQL sobre SQLite</h2>
              <p className="section-sub">
                Selecciona una consulta para ver qué pregunta responde, el código SQL ejecutado en{' '}
                <code>db/incidents.db</code> y la tabla de resultados reales.
              </p>

              <div className="sql-workbench">
                <div className="sql-menu">
                  {sqlQueries.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      className={`sql-menu-btn ${selectedQueryId === q.id ? 'active' : ''}`}
                      onClick={() => setSelectedQueryId(q.id)}
                    >
                      {q.title}
                    </button>
                  ))}
                </div>

                <div>
                  <h3>{activeQuery.title}</h3>
                  <p className="section-sub" style={{ marginBottom: '0.5rem' }}>
                    {SQL_EXPLANATIONS[activeQuery.id]}
                  </p>
                  <pre className="sql-code">{activeQuery.sql}</pre>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          {activeQuery.columns.map((col) => (
                            <th key={col}>{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeQuery.rows.map((row, idx) => (
                          <tr key={idx}>
                            {activeQuery.columns.map((col) => (
                              <td key={col}>{row[col] === null ? 'NULL' : String(row[col])}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'eda' && (
          <>
            <section className="surface">
              <h2 className="section-heading">Etapa 3: Estadística descriptiva</h2>
              <p className="section-sub">
                En ciberseguridad, unos pocos ataques críticos generan pérdidas muy elevadas. Por eso
                la <strong>media</strong> es considerablemente mayor que la <strong>mediana</strong>.
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Variable</th>
                      <th>Media</th>
                      <th>Mediana</th>
                      <th>Mínimo</th>
                      <th>Máximo</th>
                      <th>Desviación estándar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(metrics.eda.numeric_summary).map(([col, st]) => (
                      <tr key={col}>
                        <td><code>{col}</code></td>
                        <td>{st.mean.toLocaleString()}</td>
                        <td>{st.median.toLocaleString()}</td>
                        <td>{st.min.toLocaleString()}</td>
                        <td>{st.max.toLocaleString()}</td>
                        <td>{st.std.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="two-col">
              <section className="surface">
                <h3>Distribución por tipo de ataque y severidad</h3>
                <p className="section-sub" style={{ marginBottom: '0.25rem' }}>
                  <strong>Qué revela:</strong> Phishing y Malware concentran el mayor volumen, pero
                  Ransomware y SQL Injection presentan la mayor proporción de casos Críticos.
                </p>
                <img
                  className="figure-plate"
                  src="/figures/01_attack_type_distribution.png"
                  alt="Distribución de incidentes por tipo de ataque y severidad"
                />
              </section>

              <section className="surface">
                <h3>Impacto financiero según severidad</h3>
                <p className="section-sub" style={{ marginBottom: '0.25rem' }}>
                  <strong>Qué revela:</strong> El costo crece de manera exponencial con la severidad;
                  los ataques críticos promedian más de $18,000 USD.
                </p>
                <img
                  className="figure-plate"
                  src="/figures/02_impact_by_severity_boxplot.png"
                  alt="Boxplot de impacto financiero por severidad"
                />
              </section>
            </div>

            <section className="surface">
              <h3>Matriz de correlación entre variables numéricas</h3>
              <p className="section-sub" style={{ marginBottom: '0.25rem' }}>
                <strong>Qué revela:</strong> El volumen de bytes transferidos y la cantidad de paquetes
                crecen juntos, patrón característico de ataques volumétricos como DDoS.
              </p>
              <img
                className="figure-plate"
                style={{ maxWidth: '680px' }}
                src="/figures/03_correlation_heatmap.png"
                alt="Matriz de correlación"
              />
            </section>
          </>
        )}

        {activeTab === 'ml' && (
          <>
            <section className="surface">
              <h2 className="section-heading">Etapas 5 y 6: Comparación de modelos (Split 80/20)</h2>
              <p className="section-sub">
                Entrenamos tres algoritmos clásicos de <code>scikit-learn</code> con{' '}
                <strong>{metrics.dataset.train_size} incidentes (80%)</strong> y los evaluamos con{' '}
                <strong>{metrics.dataset.test_size} casos nuevos (20%)</strong>.
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Modelo</th>
                      <th>Accuracy</th>
                      <th>F1 Macro</th>
                      <th>Cómo funciona</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(metrics.models).map(([name, vals]) => (
                      <tr key={name}>
                        <td><strong>{name}</strong></td>
                        <td>{(vals.accuracy * 100).toFixed(2)}%</td>
                        <td>{(vals.f1_macro * 100).toFixed(2)}%</td>
                        <td style={{ color: 'var(--ink-secondary)' }}>
                          {name === 'KNN'
                            ? 'Compara cada incidente nuevo con los 9 casos históricos más similares.'
                            : name === 'DecisionTree'
                            ? 'Construye reglas jerárquicas según impacto económico, bytes y bloqueo.'
                            : 'Calcula probabilidades asumiendo independencia entre variables.'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="two-col">
              <section className="surface">
                <h3>Matriz de confusión ({metrics.best_model})</h3>
                <p className="section-sub" style={{ marginBottom: '0.25rem' }}>
                  La diagonal principal muestra las predicciones correctas. Los desaciertos ocurren
                  entre categorías contiguas (por ejemplo, Alta frente a Media o Crítica).
                </p>
                <img
                  className="figure-plate"
                  src="/figures/04_confusion_matrix_best_model.png"
                  alt="Matriz de confusión del mejor modelo"
                />
              </section>

              <section className="surface">
                <h3>Limitaciones, sesgos y uso responsable</h3>
                <ul style={{ paddingLeft: '1.25rem', color: 'var(--ink-secondary)', marginTop: '0.6rem' }}>
                  <li style={{ marginBottom: '0.75rem' }}>
                    <strong>Alcance del dataset:</strong> Al ser sintético y anonimizado, permite
                    demostrar el ciclo completo sin exponer datos sensibles, pero no captura ataques
                    inéditos (<em>zero-day</em>).
                  </li>
                  <li style={{ marginBottom: '0.75rem' }}>
                    <strong>Costo de los errores:</strong> En ciberseguridad, clasificar un ataque
                    Crítico como Medio (falso negativo) es más peligroso que una falsa alarma.
                  </li>
                  <li>
                    <strong>Uso en escenario real:</strong> Es apropiado únicamente como herramienta de
                    apoyo para el triaje inicial de alertas, siempre bajo supervisión de un analista.
                  </li>
                </ul>
              </section>
            </div>

            <div className="two-col">
              <section className="surface">
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.75rem' }}>
                  <CheckCircle2 size={18} color="#047857" />
                  Ejemplos de aciertos en prueba
                </h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Ataque</th>
                        <th>Impacto USD</th>
                        <th>Real</th>
                        <th>Predicho</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.correct_examples.map((ex, i) => (
                        <tr key={i}>
                          <td>{ex.attack_type}</td>
                          <td>${ex.financial_impact_usd.toLocaleString()}</td>
                          <td><span className={`sev-badge sev-${ex.actual_severity}`}>{ex.actual_severity}</span></td>
                          <td><span className={`sev-badge sev-${ex.predicted_severity}`}>{ex.predicted_severity}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="surface">
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.75rem' }}>
                  <AlertCircle size={18} color="#b45309" />
                  Ejemplos de errores en prueba
                </h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Ataque</th>
                        <th>Impacto USD</th>
                        <th>Real</th>
                        <th>Predicho</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.error_examples.map((ex, i) => (
                        <tr key={i}>
                          <td>{ex.attack_type}</td>
                          <td>${ex.financial_impact_usd.toLocaleString()}</td>
                          <td><span className={`sev-badge sev-${ex.actual_severity}`}>{ex.actual_severity}</span></td>
                          <td><span className={`sev-badge sev-${ex.predicted_severity}`}>{ex.predicted_severity}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </>
        )}

        {activeTab === 'simulator' && (
          <section className="surface">
            <h2 className="section-heading">Simulador de clasificación de incidentes</h2>
            <p className="section-sub">
              Elige un escenario preconfigurado o ajusta las variables para observar cómo cambia la
              severidad estimada y qué factores explican el resultado.
            </p>

            <div className="preset-list">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  className="preset-chip"
                  onClick={() => setForm(p.values)}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className="sim-grid">
              <div className="fields-grid">
                <div className="field">
                  <label htmlFor="attack_type">Tipo de ataque</label>
                  <select
                    id="attack_type"
                    value={form.attack_type}
                    onChange={(e) => setForm({ ...form, attack_type: e.target.value })}
                  >
                    <option>Phishing</option>
                    <option>Malware</option>
                    <option>DDoS</option>
                    <option>Ransomware</option>
                    <option>Brute Force</option>
                    <option>SQL Injection</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="impact">Impacto financiero (USD)</label>
                  <input
                    id="impact"
                    type="number"
                    min="0"
                    value={form.financial_impact_usd}
                    onChange={(e) => setForm({ ...form, financial_impact_usd: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="bytes">Bytes transferidos</label>
                  <input
                    id="bytes"
                    type="number"
                    min="0"
                    value={form.bytes_transferred}
                    onChange={(e) => setForm({ ...form, bytes_transferred: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="logins">Intentos fallidos de acceso</label>
                  <input
                    id="logins"
                    type="number"
                    min="0"
                    value={form.failed_logins}
                    onChange={(e) => setForm({ ...form, failed_logins: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="blocked">Estado de bloqueo</label>
                  <select
                    id="blocked"
                    value={form.is_blocked}
                    onChange={(e) => setForm({ ...form, is_blocked: Number(e.target.value) })}
                  >
                    <option value={1}>Bloqueado automáticamente (1)</option>
                    <option value={0}>No bloqueado (0)</option>
                  </select>
                </div>
              </div>

              <div className="verdict-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600 }}>Severidad estimada:</span>
                  <span
                    className={`sev-badge sev-${prediction.severity}`}
                    style={{ fontSize: '0.98rem', padding: '0.28rem 0.85rem' }}
                  >
                    {prediction.severity}
                  </span>
                </div>
                <p style={{ marginTop: '0.5rem', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                  Índice de riesgo calculado: <code>{prediction.score}</code>
                </p>
                <ul className="verdict-reasons">
                  {prediction.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        <footer className="footer">
          <span>Análisis de Incidentes de Ciberseguridad — Proyecto Integrador UNSAAC (Tema 4)</span>
          <span>
            <a
              href="https://github.com/LuisAnthony1/Analisis-de-incidentes-de-ciberseguridad"
              target="_blank"
              rel="noreferrer"
            >
              Repositorio en GitHub
            </a>
            {' · '}
            <a
              href="https://colab.research.google.com/github/LuisAnthony1/Analisis-de-incidentes-de-ciberseguridad/blob/main/notebooks/01_pipeline.ipynb"
              target="_blank"
              rel="noreferrer"
            >
              Notebook en Google Colab
            </a>
          </span>
        </footer>
      </main>
    </>
  )
}
