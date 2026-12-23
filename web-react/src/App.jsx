import { useEffect, useMemo, useState } from 'react'
import {
  Shield,
  Database,
  BarChart3,
  Brain,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react'

const TABS = [
  { id: 'overview', label: '¿De qué trata?', icon: Shield },
  { id: 'sql', label: 'Datos y SQL (Etapas 1-2)', icon: Database },
  { id: 'eda', label: 'Estadística y Gráficos (Etapa 3)', icon: BarChart3 },
  { id: 'ml', label: 'IA y Evaluación (Etapas 4-6)', icon: Brain },
  { id: 'simulator', label: 'Simulador en Vivo', icon: Sparkles },
]

const SQL_EXPLANATIONS = {
  Q1: '¿Cuántos incidentes tenemos en total y en qué fechas ocurrieron? Sirve para verificar el tamaño real del archivo y detectar si hay IDs repetidos.',
  Q2: '¿Qué tipos de ciberataques ocurren con más frecuencia? Permite priorizar defensas contra los ataques más comunes (como Phishing y Malware).',
  Q3: '¿Cuánto tiempo tarda el equipo en responder y cuánto dinero cuesta cada nivel de severidad en promedio?',
  Q4: '¿Qué ataques graves (Alta o Crítica) NO lograron ser bloqueados automáticamente? Es la lista más urgente para el equipo de seguridad.',
  Q5: '¿Qué herramienta (SIEM, Firewall, IDS/IPS, EDR) detecta más incidentes y cuál tiene mejor tasa de bloqueo?',
  Q6: 'Auditoría de calidad: ¿Cuántos registros llegaron con datos incompletos antes de la limpieza?',
}

const PRESETS = [
  {
    name: 'Ransomware Crítico (No bloqueado)',
    values: {
      attack_type: 'Ransomware',
      target_system: 'Database',
      protocol: 'TCP',
      financial_impact_usd: 35000,
      bytes_transferred: 180000,
      failed_logins: 6,
      response_time_min: 95,
      is_blocked: 0,
    },
  },
  {
    name: 'Phishing Leve (Bloqueado)',
    values: {
      attack_type: 'Phishing',
      target_system: 'Email Gateway',
      protocol: 'SMTP',
      financial_impact_usd: 450,
      bytes_transferred: 3200,
      failed_logins: 1,
      response_time_min: 18,
      is_blocked: 1,
    },
  },
  {
    name: 'Ataque DDoS Masivo',
    values: {
      attack_type: 'DDoS',
      target_system: 'Web Server',
      protocol: 'UDP',
      financial_impact_usd: 11500,
      bytes_transferred: 950000,
      failed_logins: 0,
      response_time_min: 42,
      is_blocked: 0,
    },
  },
  {
    name: 'Fuerza Bruta (Bloqueado)',
    values: {
      attack_type: 'Brute Force',
      target_system: 'API Gateway',
      protocol: 'SSH',
      financial_impact_usd: 900,
      bytes_transferred: 2400,
      failed_logins: 140,
      response_time_min: 22,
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

  const reasons = []
  reasons.push(`El tipo de ataque "${form.attack_type}" aporta un riesgo base de ${base.toFixed(2)}.`)
  if (Number(form.financial_impact_usd) >= 10000) {
    reasons.push(`El impacto económico estimado ($${Number(form.financial_impact_usd).toLocaleString()} USD) eleva fuertemente la severidad.`)
  }
  if (Number(form.is_blocked) === 0) {
    reasons.push('Al NO ser bloqueado automáticamente, el riesgo aumenta (+0.55).')
  } else {
    reasons.push('Fue bloqueado automáticamente, lo cual reduce el riesgo inmediato (-0.25).')
  }
  if (Number(form.failed_logins) >= 50) {
    reasons.push(`Presenta ${form.failed_logins} intentos fallidos de acceso, señal clara de intrusión persistente.`)
  }

  return { severity, score: total.toFixed(2), reasons }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('overview')
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [form, setForm] = useState(PRESETS[0].values)

  useEffect(() => {
    fetch('/data/dashboard_data.json')
      .then((res) => {
        if (!res.ok) throw new Error('No se pudo cargar dashboard_data.json')
        return res.json()
      })
      .then(setData)
      .catch((err) => setError(err.message))
  }, [])

  const prediction = useMemo(() => predictSeverityClient(form), [form])

  if (error) {
    return (
      <div className="container">
        <div className="card">
          <h2>Error al cargar datos</h2>
          <p className="muted">{error}</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="container">
        <div className="card">Cargando datos de CyberPulse IA...</div>
      </div>
    )
  }

  const { metrics, sql_queries: sqlQueries } = data

  return (
    <div className="container">
      <header className="header">
        <span className="badge-uni">
          UNSAAC • Ingeniería Informática y de Sistemas • Pensamiento Computacional e IA (2026)
        </span>
        <h1>🛡️ CyberPulse IA — Análisis y Clasificación de Incidentes de Ciberseguridad</h1>
        <p>
          Plataforma interactiva diseñada para explicar paso a paso cómo convertimos datos crudos de
          ciberataques en un sistema de Inteligencia Artificial capaz de priorizar alertas según su
          severidad (<strong>Baja, Media, Alta o Crítica</strong>).
        </p>
      </header>

      <nav className="tabs" aria-label="Secciones del proyecto">
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={17} />
              {tab.label}
            </button>
          )
        })}
      </nav>

      {activeTab === 'overview' && (
        <>
          <div className="grid-4">
            <div className="card">
              <div className="kpi-label">Incidentes analizados (limpios)</div>
              <div className="kpi-value">{metrics.cleaning.clean_rows.toLocaleString()}</div>
              <div className="muted">De {metrics.cleaning.initial_rows.toLocaleString()} registros originales</div>
            </div>
            <div className="card">
              <div className="kpi-label">Tasa de bloqueo automático</div>
              <div className="kpi-value">{metrics.eda.blocked_rate_pct}%</div>
              <div className="muted">Incidentes detenidos por defensas</div>
            </div>
            <div className="card">
              <div className="kpi-label">Mejor algoritmo de IA</div>
              <div className="kpi-value">{metrics.best_model}</div>
              <div className="muted">Comparado frente a Árbol y Naive Bayes</div>
            </div>
            <div className="card">
              <div className="kpi-label">Precisión (Accuracy 80/20)</div>
              <div className="kpi-value">{(metrics.best_accuracy * 100).toFixed(1)}%</div>
              <div className="muted">Evaluado en {metrics.dataset.test_size} casos nuevos</div>
            </div>
          </div>

          <section className="card">
            <h2><Info size={20} color="#38bdf8" /> ¿Cuál es el problema y por qué importa?</h2>
            <p>
              Una organización recibe cientos o miles de alertas de seguridad al día (intentos de
              Phishing, Malware, ataques DDoS, Ransomware, etc.). Si un analista revisa todas por
              igual, un ataque crítico como un <strong>Ransomware</strong> puede pasar desapercibido
              y causar pérdidas enormes.
            </p>
            <div className="callout">
              <strong>Pregunta que respondemos con datos:</strong> ¿Podemos usar estadísticas, una
              base de datos SQL y un modelo de Machine Learning en Python para clasificar
              automáticamente la <strong>severidad</strong> de un incidente y ayudar a decidir qué
              atender primero?
            </div>
          </section>

          <section className="card">
            <h2>🔄 Flujo completo del proyecto (del dato crudo a la IA)</h2>
            <p className="muted">
              Siguiendo la metodología del curso, el proyecto integra cinco pilares en orden lógico:
            </p>
            <div className="flow-grid">
              <div className="flow-step">
                <span className="step-num">1. Estadística</span>
                <strong>Comprender</strong>
                <span className="muted">
                  Promedios, medianas, frecuencias y gráficos para entender cómo se comportan los ataques.
                </span>
              </div>
              <div className="flow-step">
                <span className="step-num">2. Base de Datos</span>
                <strong>Organizar (SQLite)</strong>
                <span className="muted">
                  Almacenar los 2,540 registros en SQL y consultarlos con COUNT, GROUP BY, AVG y WHERE.
                </span>
              </div>
              <div className="flow-step">
                <span className="step-num">3. Python</span>
                <strong>Limpiar y procesar</strong>
                <span className="muted">
                  Eliminar 40 filas duplicadas y rellenar valores faltantes antes de entrenar modelos.
                </span>
              </div>
              <div className="flow-step">
                <span className="step-num">4. Machine Learning</span>
                <strong>Aprender patrones</strong>
                <span className="muted">
                  Entrenar con el 80% de los datos y medir aciertos reales con el 20% restante.
                </span>
              </div>
              <div className="flow-step">
                <span className="step-num">5. Inteligencia Artificial</span>
                <strong>Apoyar decisiones</strong>
                <span className="muted">
                  Predecir la severidad de nuevos incidentes como apoyo al analista humano (triaje).
                </span>
              </div>
            </div>
          </section>
        </>
      )}

      {activeTab === 'sql' && (
        <>
          <section className="card">
            <h2>🧹 Etapa 1 y 4: Calidad de Datos y Limpieza</h2>
            <p>
              Antes de confiar en cualquier resultado, auditamos el archivo original{' '}
              <code>data/raw/cybersecurity_incidents.csv</code>. Encontramos{' '}
              <strong>{metrics.cleaning.duplicates_removed} filas duplicadas</strong> y valores
              vacíos en 3 columnas (<code>bytes_transferred</code>, <code>response_time_min</code> y{' '}
              <code>source_country</code>).
            </p>
            <div className="callout">
              <strong>Cómo lo resolvimos:</strong> Eliminamos los duplicados exactos (quedando{' '}
              <strong>{metrics.cleaning.clean_rows} registros únicos</strong>), rellenamos los
              números faltantes con la <strong>mediana</strong> (para no dejarnos engañar por valores
              extremos) y los países faltantes con la etiqueta <code>&quot;Unknown&quot;</code>.
            </div>
          </section>

          <section className="card">
            <h2>🗄️ Etapa 2: Consultas SQL sobre SQLite (<code>db/incidents.db</code>)</h2>
            <p className="muted">
              Cada consulta responde una pregunta concreta de negocio o auditoría sobre los incidentes:
            </p>
          </section>

          {sqlQueries.map((q) => (
            <div className="card" key={q.id}>
              <h3>{q.title}</h3>
              <p className="muted">{SQL_EXPLANATIONS[q.id] || 'Consulta exploratoria SQL.'}</p>
              <pre className="sql-box">{q.sql}</pre>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {q.columns.map((col) => (
                        <th key={col}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {q.rows.map((row, idx) => (
                      <tr key={idx}>
                        {q.columns.map((col) => (
                          <td key={col}>{String(row[col])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </>
      )}

      {activeTab === 'eda' && (
        <>
          <section className="card">
            <h2>📊 Etapa 3: Estadística Descriptiva (¿Qué dicen los números?)</h2>
            <p className="muted">
              En ciberseguridad, pocos ataques críticos cuestan muchísimo dinero. Por eso la{' '}
              <strong>media (promedio)</strong> es mucho más alta que la{' '}
              <strong>mediana (valor central)</strong>.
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
                    <th>Desv. Estándar</th>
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

          <div className="grid-2">
            <div className="card">
              <h3>Gráfico 1: Incidentes por Tipo de Ataque y Severidad</h3>
              <p className="muted">
                <strong>¿Qué revela?</strong> Phishing y Malware son los más frecuentes, pero
                Ransomware y SQL Injection concentran la mayor proporción de casos Críticos.
              </p>
              <img
                className="figure-img"
                src="/figures/01_attack_type_distribution.png"
                alt="Distribución por tipo de ataque y severidad"
              />
            </div>

            <div className="card">
              <h3>Gráfico 2: Impacto Financiero según Severidad</h3>
              <p className="muted">
                <strong>¿Qué revela?</strong> A mayor severidad, el impacto económico crece de forma
                exponencial (escala logarítmica): los ataques críticos superan fácilmente los $18,000 USD promedio.
              </p>
              <img
                className="figure-img"
                src="/figures/02_impact_by_severity_boxplot.png"
                alt="Boxplot impacto financiero por severidad"
              />
            </div>
          </div>

          <div className="card">
            <h3>Gráfico 3: Matriz de Correlación de Variables</h3>
            <p className="muted">
              <strong>¿Qué revela?</strong> Muestra qué variables se mueven juntas: por ejemplo, un
              mayor volumen de bytes transferidos suele ir acompañado de más paquetes de red (típico en ataques DDoS).
            </p>
            <img
              className="figure-img"
              style={{ maxWidth: '680px' }}
              src="/figures/03_correlation_heatmap.png"
              alt="Matriz de correlación"
            />
          </div>
        </>
      )}

      {activeTab === 'ml' && (
        <>
          <section className="card">
            <h2>🤖 Etapas 5 y 6: Entrenamiento y Comparación (Split 80% / 20%)</h2>
            <p>
              Dividimos los 2,500 incidentes limpios en <strong>{metrics.dataset.train_size} casos (80%)</strong>{' '}
              para entrenar a los modelos y <strong>{metrics.dataset.test_size} casos (20%)</strong>{' '}
              que nunca habían visto para evaluarlos de forma justa.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Algoritmo</th>
                    <th>Accuracy (Exactitud)</th>
                    <th>F1 Macro</th>
                    <th>Interpretación sencilla</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(metrics.models).map(([name, vals]) => (
                    <tr key={name}>
                      <td><strong>{name}</strong></td>
                      <td>{(vals.accuracy * 100).toFixed(2)}%</td>
                      <td>{(vals.f1_macro * 100).toFixed(2)}%</td>
                      <td className="muted">
                        {name === 'KNN'
                          ? 'Clasifica comparando con los 9 incidentes históricos más parecidos.'
                          : name === 'DecisionTree'
                          ? 'Crea reglas tipo "si impacto > X y no bloqueado -> Crítica".'
                          : 'Asume independencia entre variables; sufre cuando están correlacionadas.'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid-2">
            <div className="card">
              <h3>Matriz de Confusión ({metrics.best_model})</h3>
              <p className="muted">
                La diagonal principal muestra los aciertos. Los errores ocurren casi siempre entre
                niveles vecinos (por ejemplo, confundir <em>Alta</em> con <em>Media</em> o <em>Crítica</em>).
              </p>
              <img
                className="figure-img"
                src="/figures/04_confusion_matrix_best_model.png"
                alt="Matriz de confusión"
              />
            </div>

            <div className="card">
              <h3>⚠️ Limitaciones, Sesgos y Uso Real</h3>
              <ul style={{ paddingLeft: '1.2rem', marginTop: '0.5rem' }} className="muted">
                <li style={{ marginBottom: '0.6rem' }}>
                  <strong>Datos sintéticos:</strong> Aunque imitan métricas reales, no reemplazan logs
                  reales de red ni capturan ataques inéditos (<em>zero-day</em>).
                </li>
                <li style={{ marginBottom: '0.6rem' }}>
                  <strong>Riesgo de falsos negativos:</strong> Si un ataque Crítico se predice como
                  Medio, el analista podría atenderlo tarde.
                </li>
                <li>
                  <strong>¿Sirve en la vida real?</strong> Sí, pero solo como{' '}
                  <strong>asistente de triaje</strong> para priorizar alertas bajo supervisión humana,
                  nunca para bloquear sistemas automáticamente sin validación.
                </li>
              </ul>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3><CheckCircle2 size={18} color="#10b981" /> Ejemplos de Aciertos en Prueba</h3>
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
                        <td><span className={`pill pill-${ex.actual_severity}`}>{ex.actual_severity}</span></td>
                        <td><span className={`pill pill-${ex.predicted_severity}`}>{ex.predicted_severity}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h3><AlertTriangle size={18} color="#f59e0b" /> Ejemplos de Errores en Prueba</h3>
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
                        <td><span className={`pill pill-${ex.actual_severity}`}>{ex.actual_severity}</span></td>
                        <td><span className={`pill pill-${ex.predicted_severity}`}>{ex.predicted_severity}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'simulator' && (
        <section className="card">
          <h2>🔮 Simulador Interactivo de Severidad</h2>
          <p className="muted">
            Prueba escenarios rápidos con un clic o modifica los valores para entender cómo evalúa el
            sistema la gravedad de un incidente.
          </p>

          <div className="preset-row">
            {PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                className="preset-btn"
                onClick={() => setForm(p.values)}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="form-grid">
            <div>
              <label>Tipo de ataque</label>
              <select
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
            <div>
              <label>Impacto financiero estimado (USD)</label>
              <input
                type="number"
                min="0"
                value={form.financial_impact_usd}
                onChange={(e) => setForm({ ...form, financial_impact_usd: e.target.value })}
              />
            </div>
            <div>
              <label>Bytes transferidos</label>
              <input
                type="number"
                min="0"
                value={form.bytes_transferred}
                onChange={(e) => setForm({ ...form, bytes_transferred: e.target.value })}
              />
            </div>
            <div>
              <label>Intentos fallidos de login</label>
              <input
                type="number"
                min="0"
                value={form.failed_logins}
                onChange={(e) => setForm({ ...form, failed_logins: e.target.value })}
              />
            </div>
            <div>
              <label>¿Fue bloqueado automáticamente?</label>
              <select
                value={form.is_blocked}
                onChange={(e) => setForm({ ...form, is_blocked: Number(e.target.value) })}
              >
                <option value={1}>Sí, bloqueado (1)</option>
                <option value={0}>No, pasó las defensas (0)</option>
              </select>
            </div>
          </div>

          <div className="result-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span>Severidad estimada:</span>
              <span className={`pill pill-${prediction.severity}`} style={{ fontSize: '1rem', padding: '0.3rem 0.9rem' }}>
                {prediction.severity}
              </span>
              <span className="muted">(Índice de riesgo calculado: {prediction.score})</span>
            </div>
            <ul style={{ paddingLeft: '1.2rem', marginTop: '0.75rem' }} className="muted">
              {prediction.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <footer className="footer">
        <span>CyberPulse IA — Proyecto Integrador UNSAAC (Tema 4: Ciberseguridad)</span>
        <span>
          <a
            href="https://github.com/LuisAnthony1/Analisis-de-incidentes-de-ciberseguridad"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          {' • '}
          <a
            href="https://colab.research.google.com/drive/1bPCyWRaSgR5CuDueGeE79AMqxoN8nX6O?usp=sharing"
            target="_blank"
            rel="noreferrer"
          >
            Google Colab
          </a>
        </span>
      </footer>
    </div>
  )
}
