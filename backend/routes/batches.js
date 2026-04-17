const router = require('express').Router()
const { db, sql } = require('../db')
const { authenticate, requireRole } = require('../middleware/auth')
const { logAudit } = require('../middleware/audit')

// Returns batch row with computed stats — called with $1 = batch id or dynamic WHERE
async function getBatchWithStats(whereClause, params) {
  const rows = await sql(
    `SELECT b.*,
      ct.name as course_name, ct.category, ct.age_min, ct.age_max,
      ct.success_threshold_fill_rate as ct_threshold_fill,
      ct.success_threshold_revenue as ct_threshold_revenue,
      u.name as instructor_name,
      COUNT(r.id) as enrolled,
      (b.max_capacity - COUNT(r.id)) as seats_available,
      CASE WHEN b.max_capacity > 0
        THEN ROUND(COUNT(r.id)::numeric * 100 / b.max_capacity, 1)::float8 ELSE 0 END as fill_rate,
      COALESCE(SUM(p.amount), 0) as actual_revenue,
      (b.max_capacity * b.actual_fee) as projected_revenue,
      CASE WHEN (b.max_capacity * b.actual_fee) > 0
        THEN ROUND(COALESCE(SUM(p.amount),0)::numeric * 100 / (b.max_capacity * b.actual_fee)::numeric, 1)::float8
        ELSE 0 END as revenue_achievement
    FROM batches b
    JOIN course_types ct ON b.course_type_id = ct.id
    LEFT JOIN users u ON b.instructor_id = u.id
    LEFT JOIN registrations r ON b.id = r.batch_id AND r.status = 'active'
    LEFT JOIN payments p ON r.id = p.registration_id AND p.payment_type != 'refund'
    ${whereClause}
    GROUP BY b.id,ct.name,ct.category,ct.age_min,ct.age_max,
      ct.success_threshold_fill_rate,ct.success_threshold_revenue,u.name
    ORDER BY b.start_date DESC`,
    params
  )
  return rows
}

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, course_type_id, instructor_id } = req.query
    const conditions = ['1=1']
    const params = []

    if (status)         { conditions.push(`b.status = $${params.push(status)}`) }
    if (course_type_id) { conditions.push(`b.course_type_id = $${params.push(Number(course_type_id))}`) }
    if (instructor_id)  { conditions.push(`b.instructor_id = $${params.push(Number(instructor_id))}`) }
    if (req.user.role === 'instructor') { conditions.push(`b.instructor_id = $${params.push(req.user.id)}`) }

    const rows = await getBatchWithStats('WHERE ' + conditions.join(' AND '), params)
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/:id', authenticate, async (req, res) => {
  try {
    const [batch] = await getBatchWithStats('WHERE b.id = $1', [Number(req.params.id)])
    if (!batch) return res.status(404).json({ error: 'Batch not found' })
    res.json(batch)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const { course_type_id, batch_name, batch_code, start_date, end_date,
      time_slots, max_capacity, instructor_id, venue, actual_fee, status } = req.body

    if (!course_type_id || !batch_name || !start_date || !end_date || !max_capacity || actual_fee == null)
      return res.status(400).json({ error: 'Missing required fields' })
    if (new Date(end_date) <= new Date(start_date))
      return res.status(400).json({ error: 'End date must be after start date' })

    const ct = await db.get('SELECT id FROM course_types WHERE id = ? AND is_active = 1', course_type_id)
    if (!ct) return res.status(404).json({ error: 'Course type not found' })

    const row = await db.run(
      `INSERT INTO batches (course_type_id,batch_name,batch_code,start_date,end_date,time_slots,
         max_capacity,instructor_id,venue,actual_fee,status,created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`,
      course_type_id, batch_name, batch_code || null, start_date, end_date,
      JSON.stringify(time_slots || []), max_capacity, instructor_id || null,
      venue || null, actual_fee, status || 'draft', req.user.id
    )
    const [created] = await getBatchWithStats('WHERE b.id = $1', [row.id])
    await logAudit(req.user.id, 'CREATE', 'batch', created.id, null, created, req.ip)
    res.status(201).json(created)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.put('/:id', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const old = await db.get('SELECT * FROM batches WHERE id = ?', req.params.id)
    if (!old) return res.status(404).json({ error: 'Batch not found' })

    const { batch_name, batch_code, start_date, end_date, time_slots,
      max_capacity, instructor_id, venue, actual_fee, status } = req.body

    const newStart = start_date || old.start_date
    const newEnd   = end_date   || old.end_date
    if (new Date(newEnd) <= new Date(newStart))
      return res.status(400).json({ error: 'End date must be after start date' })

    const newInstructor = instructor_id !== undefined ? instructor_id : old.instructor_id

    await db.run(
      `UPDATE batches SET batch_name=?,batch_code=?,start_date=?,end_date=?,time_slots=?,
         max_capacity=?,instructor_id=?,venue=?,actual_fee=?,status=?,updated_at=NOW()
       WHERE id=?`,
      batch_name || old.batch_name,
      batch_code !== undefined ? batch_code : old.batch_code,
      newStart, newEnd,
      time_slots ? JSON.stringify(time_slots) : old.time_slots,
      max_capacity || old.max_capacity, newInstructor,
      venue !== undefined ? venue : old.venue,
      actual_fee !== undefined ? actual_fee : old.actual_fee,
      status || old.status, req.params.id
    )

    const [updated] = await getBatchWithStats('WHERE b.id = $1', [Number(req.params.id)])
    await logAudit(req.user.id, 'UPDATE', 'batch', updated.id, old, updated, req.ip)
    res.json(updated)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const batch = await db.get('SELECT * FROM batches WHERE id = ?', req.params.id)
    if (!batch) return res.status(404).json({ error: 'Batch not found' })

    const [{ count }] = await db.all(
      "SELECT COUNT(*) as count FROM registrations WHERE batch_id = ?",
      req.params.id
    )
    if (Number(count) > 0)
      return res.status(400).json({ error: `Cannot delete "${batch.batch_name}" — it has ${count} registration(s). Cancel it instead.` })

    if (!['open', 'in_progress', 'draft'].includes(batch.status))
      return res.status(400).json({ error: `Only open or in-progress batches with no registrations can be deleted.` })

    await db.run('DELETE FROM batches WHERE id=?', req.params.id)
    await logAudit(req.user.id, 'DELETE', 'batch', batch.id, batch, null, req.ip)
    res.json({ message: 'Batch deleted' })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/:id/registrations', authenticate, async (req, res) => {
  try {
    const rows = await db.all(
      `SELECT r.*, s.name as student_name, s.age, s.phone, s.email, s.guardian_name,
         COALESCE(SUM(p.amount), 0) as amount_paid
       FROM registrations r
       JOIN students s ON r.student_id = s.id
       LEFT JOIN payments p ON r.id = p.registration_id AND p.payment_type != 'refund'
       WHERE r.batch_id = ?
       GROUP BY r.id,s.name,s.age,s.phone,s.email,s.guardian_name
       ORDER BY r.registration_date`,
      req.params.id
    )
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
