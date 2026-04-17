const router = require('express').Router()
const { db, sql } = require('../db')
const { authenticate, requireRole } = require('../middleware/auth')

async function getThresholds() {
  const rows = await db.all(
    "SELECT key, value FROM app_config WHERE key IN ('success_threshold_fill_rate','success_threshold_revenue','marginal_threshold')"
  )
  const cfg = Object.fromEntries(rows.map(r => [r.key, parseFloat(r.value)]))
  return {
    success:    cfg.success_threshold_fill_rate || 70,
    successRev: cfg.success_threshold_revenue   || 70,
    marginal:   cfg.marginal_threshold          || 50,
  }
}

function calcStatus(fillRate, revAch, t, ctFill, ctRev) {
  const tF = ctFill || t.success
  const tR = ctRev  || t.successRev
  if (fillRate >= tF && revAch >= tR) return 'success'
  if (fillRate < t.marginal && revAch < t.marginal) return 'failure'
  return 'marginal'
}

// ── Dashboard ────────────────────────────────────────────────────────────────
router.get('/dashboard', authenticate, requireRole('admin', 'staff', 'instructor'), async (req, res) => {
  try {
    const now = new Date()
    const pad = n => String(n).padStart(2, '0')
    const thisMonthStart   = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`
    const thisYearStart    = `${now.getFullYear()}-01-01`
    const qMonth           = Math.floor(now.getMonth() / 3) * 3 + 1
    const thisQuarterStart = `${now.getFullYear()}-${pad(qMonth)}-01`

    const [{ c: activeBatches }] = await db.all(
      "SELECT COUNT(*) as c FROM batches WHERE status IN ('open','in_progress')"
    )
    const [{ c: totalStudents }] = await db.all('SELECT COUNT(*) as c FROM students')

    const rev = async (from) => {
      const [r] = await db.all(
        "SELECT COALESCE(SUM(amount),0) as v FROM payments WHERE payment_type != 'refund' AND payment_date >= ?",
        from
      )
      return Number(r.v)
    }
    const [revenueMonth, revenueQuarter, revenueYTD] = await Promise.all([
      rev(thisMonthStart), rev(thisQuarterStart), rev(thisYearStart)
    ])

    const top5Courses = await db.all(`
      SELECT ct.name, ct.category,
        COALESCE(SUM(p.amount),0) as revenue,
        COUNT(DISTINCT r.id)::int as enrollments
      FROM course_types ct
      LEFT JOIN batches b ON ct.id = b.course_type_id
      LEFT JOIN registrations r ON b.id = r.batch_id AND r.status = 'active'
      LEFT JOIN payments p ON r.id = p.registration_id AND p.payment_type != 'refund'
      GROUP BY ct.id, ct.name, ct.category
      ORDER BY revenue DESC LIMIT 5`
    )

    const alertDays      = parseInt((await db.get("SELECT value FROM app_config WHERE key='low_enrollment_alert_days'"))?.value || 7)
    const alertThreshold = parseInt((await db.get("SELECT value FROM app_config WHERE key='low_enrollment_threshold'"))?.value || 30)
    const alertDate = new Date(now.getTime() + alertDays * 86400000).toISOString().split('T')[0]

    const lowEnrollmentAlerts = await db.all(`
      SELECT b.id, b.batch_name, b.batch_code, b.start_date, b.max_capacity,
        ct.name as course_name,
        COUNT(r.id) as enrolled,
        CASE WHEN b.max_capacity > 0
          THEN ROUND(COUNT(r.id)::numeric * 100 / b.max_capacity, 1)
          ELSE 0 END as fill_rate
      FROM batches b
      JOIN course_types ct ON b.course_type_id = ct.id
      LEFT JOIN registrations r ON b.id = r.batch_id AND r.status = 'active'
      WHERE b.status = 'open' AND b.start_date <= ?
      GROUP BY b.id, ct.name
      HAVING CASE WHEN b.max_capacity > 0
        THEN ROUND(COUNT(r.id)::numeric * 100 / b.max_capacity, 1) ELSE 0 END < ?
      ORDER BY b.start_date`,
      alertDate, alertThreshold
    )

    const recentRegs = await db.all(`
      SELECT r.registration_id, r.registration_date, s.name as student_name,
        b.batch_name, ct.name as course_name, COALESCE(SUM(p.amount),0) as amount_paid
      FROM registrations r
      JOIN students s ON r.student_id = s.id
      JOIN batches b ON r.batch_id = b.id
      JOIN course_types ct ON b.course_type_id = ct.id
      LEFT JOIN payments p ON r.id = p.registration_id AND p.payment_type != 'refund'
      WHERE r.status = 'active' AND r.created_by IS NULL
      GROUP BY r.id, r.registration_id, r.registration_date, s.name, b.batch_name, ct.name
      ORDER BY r.registration_date DESC LIMIT 5`
    )

    const monthlyRevenue = await db.all(`
      SELECT TO_CHAR(payment_date::date, 'YYYY-MM') as month, SUM(amount) as revenue
      FROM payments
      WHERE payment_type != 'refund' AND payment_date >= ?
      GROUP BY month ORDER BY month`,
      thisYearStart
    )

    res.json({
      activeBatches: Number(activeBatches),
      totalStudents: Number(totalStudents),
      revenue: { month: revenueMonth, quarter: revenueQuarter, ytd: revenueYTD },
      top5Courses,
      lowEnrollmentAlerts,
      recentRegs,
      monthlyRevenue,
    })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── Sales by Course Type ─────────────────────────────────────────────────────
router.get('/sales-by-course', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { from, to } = req.query
    const conditions = ["b.status != 'cancelled'"]
    const params = []
    if (from) { conditions.push(`b.start_date >= $${params.push(from)}`) }
    if (to)   { conditions.push(`b.start_date <= $${params.push(to)}`) }
    const batchWhere = conditions.length ? 'AND ' + conditions.join(' AND ') : ''

    const rows = await sql(
      `SELECT ct.id, ct.name, ct.category,
         COUNT(DISTINCT b.id)::int as total_batches,
         COUNT(DISTINCT r.id)::int as total_enrollments,
         COALESCE(SUM(p.amount), 0) as total_revenue,
         CASE WHEN COUNT(DISTINCT b.id) > 0
           THEN ROUND(COALESCE(SUM(p.amount),0)::numeric / COUNT(DISTINCT b.id), 2)::float8
           ELSE 0 END as avg_revenue_per_batch,
         COALESCE(SUM(b.max_capacity * b.actual_fee), 0) as total_projected
       FROM course_types ct
       LEFT JOIN batches b ON ct.id = b.course_type_id ${batchWhere}
       LEFT JOIN registrations r ON b.id = r.batch_id AND r.status = 'active'
       LEFT JOIN payments p ON r.id = p.registration_id AND p.payment_type != 'refund'
       WHERE ct.is_active = 1
       GROUP BY ct.id, ct.name, ct.category
       ORDER BY total_revenue DESC`,
      params
    )
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── Batch Performance ────────────────────────────────────────────────────────
router.get('/batch-performance', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const { from, to, status, course_type_id } = req.query
    const conditions = ["b.status != 'draft'"]
    const params = []
    if (from)           { conditions.push(`b.start_date >= $${params.push(from)}`) }
    if (to)             { conditions.push(`b.start_date <= $${params.push(to)}`) }
    if (status)         { conditions.push(`b.status = $${params.push(status)}`) }
    if (course_type_id) { conditions.push(`b.course_type_id = $${params.push(Number(course_type_id))}`) }

    const t = await getThresholds()

    const rows = await sql(
      `SELECT b.id, b.batch_code, b.batch_name, ct.name as course_name, ct.category,
         ct.success_threshold_fill_rate as ct_threshold_fill,
         ct.success_threshold_revenue as ct_threshold_revenue,
         b.start_date, b.end_date, b.max_capacity, b.actual_fee, b.status,
         u.name as instructor_name,
         COUNT(r.id) as enrolled,
         COALESCE(SUM(p.amount), 0) as actual_revenue,
         (b.max_capacity * b.actual_fee) as projected_revenue,
         CASE WHEN b.max_capacity > 0
           THEN ROUND(COUNT(r.id)::numeric * 100 / b.max_capacity, 1)::float8 ELSE 0 END as fill_rate,
         CASE WHEN (b.max_capacity * b.actual_fee) > 0
           THEN ROUND(COALESCE(SUM(p.amount),0)::numeric * 100 / (b.max_capacity * b.actual_fee)::numeric, 1)::float8
           ELSE 0 END as revenue_achievement
       FROM batches b
       JOIN course_types ct ON b.course_type_id = ct.id
       LEFT JOIN users u ON b.instructor_id = u.id
       LEFT JOIN registrations r ON b.id = r.batch_id AND r.status = 'active'
       LEFT JOIN payments p ON r.id = p.registration_id AND p.payment_type != 'refund'
       WHERE ${conditions.join(' AND ')}
       GROUP BY b.id,ct.name,ct.category,ct.success_threshold_fill_rate,
         ct.success_threshold_revenue,u.name
       ORDER BY b.start_date DESC`,
      params
    )

    const result = rows.map(b => ({
      ...b,
      fill_rate:          Number(b.fill_rate),
      revenue_achievement: Number(b.revenue_achievement),
      actual_revenue:     Number(b.actual_revenue),
      projected_revenue:  Number(b.projected_revenue),
      variance_amount:    Number(b.actual_revenue) - Number(b.projected_revenue),
      variance_pct:       Number(b.projected_revenue) > 0
        ? Math.round((Number(b.actual_revenue) - Number(b.projected_revenue)) * 1000 / Number(b.projected_revenue)) / 10
        : 0,
      success_status: calcStatus(Number(b.fill_rate), Number(b.revenue_achievement), t, b.ct_threshold_fill, b.ct_threshold_revenue),
    }))
    res.json(result)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── Success / Failure Analysis ───────────────────────────────────────────────
router.get('/success-failure', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const { from, to, category, course_type_id } = req.query
    const conditions = ["b.status IN ('completed','in_progress')"]
    const params = []
    if (from)           { conditions.push(`b.start_date >= $${params.push(from)}`) }
    if (to)             { conditions.push(`b.start_date <= $${params.push(to)}`) }
    if (category)       { conditions.push(`ct.category = $${params.push(category)}`) }
    if (course_type_id) { conditions.push(`b.course_type_id = $${params.push(Number(course_type_id))}`) }

    const t = await getThresholds()

    const rows = await sql(
      `SELECT b.id, b.batch_code, b.batch_name, b.course_type_id,
         ct.name as course_name, ct.category,
         ct.success_threshold_fill_rate as ct_threshold_fill,
         ct.success_threshold_revenue as ct_threshold_revenue,
         b.start_date, b.end_date, b.max_capacity, b.actual_fee, b.status,
         COUNT(r.id) as enrolled,
         COALESCE(SUM(p.amount), 0) as actual_revenue,
         (b.max_capacity * b.actual_fee) as projected_revenue,
         CASE WHEN b.max_capacity > 0
           THEN ROUND(COUNT(r.id)::numeric * 100 / b.max_capacity, 1)::float8 ELSE 0 END as fill_rate,
         CASE WHEN (b.max_capacity * b.actual_fee) > 0
           THEN ROUND(COALESCE(SUM(p.amount),0)::numeric * 100 / (b.max_capacity * b.actual_fee)::numeric, 1)::float8
           ELSE 0 END as revenue_achievement
       FROM batches b
       JOIN course_types ct ON b.course_type_id = ct.id
       LEFT JOIN registrations r ON b.id = r.batch_id AND r.status = 'active'
       LEFT JOIN payments p ON r.id = p.registration_id AND p.payment_type != 'refund'
       WHERE ${conditions.join(' AND ')}
       GROUP BY b.id,ct.name,ct.category,ct.success_threshold_fill_rate,ct.success_threshold_revenue
       ORDER BY b.start_date DESC`,
      params
    )

    // Attach previous batch comparison
    const result = await Promise.all(rows.map(async b => {
      const fillRate   = Number(b.fill_rate)
      const revAch     = Number(b.revenue_achievement)
      const status     = calcStatus(fillRate, revAch, t, b.ct_threshold_fill, b.ct_threshold_revenue)

      const [prev] = await db.all(
        `SELECT b2.id, b2.batch_name, b2.start_date,
           COUNT(r2.id) as enrolled,
           COALESCE(SUM(p2.amount),0) as actual_revenue,
           (b2.max_capacity * b2.actual_fee) as projected_revenue,
           CASE WHEN b2.max_capacity > 0
             THEN ROUND(COUNT(r2.id)::numeric * 100 / b2.max_capacity, 1)::float8 ELSE 0 END as fill_rate,
           CASE WHEN (b2.max_capacity * b2.actual_fee) > 0
             THEN ROUND(COALESCE(SUM(p2.amount),0)::numeric * 100 / (b2.max_capacity * b2.actual_fee)::numeric, 1)::float8
             ELSE 0 END as revenue_achievement
         FROM batches b2
         LEFT JOIN registrations r2 ON b2.id = r2.batch_id AND r2.status = 'active'
         LEFT JOIN payments p2 ON r2.id = p2.registration_id AND p2.payment_type != 'refund'
         WHERE b2.course_type_id = ? AND b2.id != ?
           AND b2.status IN ('completed','in_progress') AND b2.start_date < ?
         GROUP BY b2.id
         ORDER BY b2.start_date DESC LIMIT 1`,
        b.course_type_id, b.id, b.start_date
      )

      return {
        ...b,
        fill_rate: fillRate,
        revenue_achievement: revAch,
        actual_revenue:  Number(b.actual_revenue),
        projected_revenue: Number(b.projected_revenue),
        success_status:  status,
        threshold_fill:  b.ct_threshold_fill    || t.success,
        threshold_revenue: b.ct_threshold_revenue || t.successRev,
        prev_batch: prev || null,
      }
    }))

    res.json(result)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── Enrollment Trend ─────────────────────────────────────────────────────────
router.get('/enrollment-trend', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const { from, to, period } = req.query
    const conditions = ["r.status = 'active'"]
    const params = []
    if (from) { conditions.push(`r.registration_date >= $${params.push(from)}`) }
    if (to)   { conditions.push(`r.registration_date <= $${params.push(to)}`) }
    const where = 'WHERE ' + conditions.join(' AND ')

    const periodExpr = period === 'quarterly'
      ? `(EXTRACT(YEAR FROM r.registration_date::date)::text || '-Q' || EXTRACT(QUARTER FROM r.registration_date::date)::text)`
      : `TO_CHAR(r.registration_date::date, 'YYYY-MM')`

    const rows = await sql(
      `SELECT ${periodExpr} as period,
         SUM(CASE WHEN s.age < 14 THEN 1 ELSE 0 END)::int as kids,
         SUM(CASE WHEN s.age >= 14 THEN 1 ELSE 0 END)::int as adults,
         COUNT(*)::int as total
       FROM registrations r
       JOIN students s ON r.student_id = s.id
       ${where}
       GROUP BY period ORDER BY period`,
      params
    )
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── Revenue Summary ──────────────────────────────────────────────────────────
router.get('/revenue-summary', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { from, to } = req.query
    const conditions = ['1=1']
    const params = []
    if (from) { conditions.push(`p.payment_date >= $${params.push(from)}`) }
    if (to)   { conditions.push(`p.payment_date <= $${params.push(to)}`) }
    const where = 'WHERE ' + conditions.join(' AND ')

    const [byMode, byAgeGroup, byCourse, [totals]] = await Promise.all([
      sql(`SELECT mode, COUNT(*)::int as transaction_count, SUM(amount) as total_amount
           FROM payments p ${where} AND p.payment_type != 'refund'
           GROUP BY mode ORDER BY total_amount DESC`, params),

      sql(`SELECT
             CASE WHEN s.age < 14 THEN 'Kids (< 14)' ELSE 'Adults (14+)' END as age_group,
             COUNT(DISTINCT r.id)::int as registrations,
             COALESCE(SUM(p.amount), 0) as revenue
           FROM payments p
           JOIN registrations r ON p.registration_id = r.id
           JOIN students s ON r.student_id = s.id
           ${where} AND p.payment_type != 'refund'
           GROUP BY age_group`, params),

      sql(`SELECT ct.name as course_name, ct.category,
             COUNT(DISTINCT r.id)::int as registrations,
             COALESCE(SUM(p.amount), 0) as revenue
           FROM payments p
           JOIN registrations r ON p.registration_id = r.id
           JOIN batches b ON r.batch_id = b.id
           JOIN course_types ct ON b.course_type_id = ct.id
           ${where} AND p.payment_type != 'refund'
           GROUP BY ct.id, ct.name, ct.category ORDER BY revenue DESC`, params),

      sql(`SELECT
             SUM(CASE WHEN payment_type != 'refund' THEN amount ELSE 0 END) as gross_revenue,
             SUM(CASE WHEN payment_type = 'refund'  THEN amount ELSE 0 END) as total_refunds,
             COUNT(CASE WHEN payment_type != 'refund' THEN 1 END)::int as total_transactions
           FROM payments p ${where}`, params),
    ])

    res.json({ byMode, byAgeGroup, byCourse, totals })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
