const router = require('express').Router()
const { db } = require('../db')
const { authenticate, requireRole } = require('../middleware/auth')
const { logAudit } = require('../middleware/audit')

const REG_QUERY = `
  SELECT r.*, s.name as student_name, s.age, s.phone, s.email, s.guardian_name,
    b.batch_name, b.actual_fee, b.start_date, b.end_date, b.status as batch_status,
    ct.name as course_name,
    COALESCE(SUM(p.amount), 0) as amount_paid,
    (b.actual_fee - COALESCE(SUM(p.amount), 0)) as balance_due
  FROM registrations r
  JOIN students s ON r.student_id = s.id
  JOIN batches b ON r.batch_id = b.id
  JOIN course_types ct ON b.course_type_id = ct.id
  LEFT JOIN payments p ON r.id = p.registration_id AND p.payment_type != 'refund'
`

router.get('/', authenticate, async (req, res) => {
  try {
    const { batch_id, status, search } = req.query
    const conditions = ['1=1']
    const params = []

    if (batch_id) { conditions.push(`r.batch_id = $${params.push(Number(batch_id))}`) }
    if (status)   { conditions.push(`r.status = $${params.push(status)}`) }
    if (search) {
      const p = `%${search}%`
      const i = params.length
      conditions.push(`(s.name ILIKE $${i+1} OR r.registration_id ILIKE $${i+2} OR s.phone ILIKE $${i+3})`)
      params.push(p, p, p)
    }

    const { neon } = require('@neondatabase/serverless')
    const sql = neon(process.env.DATABASE_URL)
    const rows = await sql(
      `${REG_QUERY} WHERE ${conditions.join(' AND ')}
       GROUP BY r.id,s.name,s.age,s.phone,s.email,s.guardian_name,
         b.batch_name,b.actual_fee,b.start_date,b.end_date,b.status,ct.name
       ORDER BY r.registration_date DESC`,
      params
    )
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/:id', authenticate, async (req, res) => {
  try {
    const { neon } = require('@neondatabase/serverless')
    const sql = neon(process.env.DATABASE_URL)
    const [reg] = await sql(
      `${REG_QUERY} WHERE r.id = $1
       GROUP BY r.id,s.name,s.age,s.phone,s.email,s.guardian_name,
         b.batch_name,b.actual_fee,b.start_date,b.end_date,b.status,ct.name`,
      [Number(req.params.id)]
    )
    if (!reg) return res.status(404).json({ error: 'Registration not found' })

    const payments = await db.all(
      'SELECT * FROM payments WHERE registration_id = ? ORDER BY payment_date',
      req.params.id
    )
    res.json({ ...reg, payments })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const { batch_id, student_name, student_age, guardian_name, phone,
      email, is_offline, notes, amount_paid, payment_mode } = req.body

    if (!batch_id || !student_name || !student_age || !phone)
      return res.status(400).json({ error: 'Batch, student name, age, and phone are required' })

    const batch = await db.get(
      `SELECT b.*, ct.age_min, ct.age_max
       FROM batches b JOIN course_types ct ON b.course_type_id = ct.id
       WHERE b.id = ?`, batch_id
    )
    if (!batch) return res.status(404).json({ error: 'Batch not found' })
    if (!['open', 'in_progress'].includes(batch.status))
      return res.status(400).json({ error: 'Batch is not accepting registrations' })

    if (batch.age_min != null && student_age < batch.age_min)
      return res.status(400).json({ error: `Minimum age for this course is ${batch.age_min} years` })
    if (batch.age_max != null && student_age > batch.age_max)
      return res.status(400).json({ error: `Maximum age for this course is ${batch.age_max} years` })

    const [{ count }] = await db.all(
      "SELECT COUNT(*) as count FROM registrations WHERE batch_id = ? AND status = 'active'",
      batch_id
    )
    if (Number(count) >= batch.max_capacity)
      return res.status(400).json({ error: 'Batch is full' })

    // Find or create student by phone
    let student = await db.get('SELECT * FROM students WHERE phone = ?', phone.trim())
    if (!student) {
      student = await db.run(
        'INSERT INTO students (name,age,guardian_name,phone,email) VALUES (?,?,?,?,?) RETURNING *',
        student_name, student_age, guardian_name || null, phone.trim(), email || null
      )
    } else {
      await db.run(
        'UPDATE students SET name=?,age=?,guardian_name=?,email=?,updated_at=NOW() WHERE id=?',
        student_name, student_age, guardian_name || null, email || null, student.id
      )
    }

    const existing = await db.get(
      "SELECT id FROM registrations WHERE batch_id = ? AND student_id = ? AND status != 'cancelled'",
      batch_id, student.id
    )
    if (existing) return res.status(400).json({ error: 'Student is already registered for this batch' })

    const regId = `REG-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`
    const reg = await db.run(
      `INSERT INTO registrations (registration_id,batch_id,student_id,is_offline,notes,created_by)
       VALUES (?,?,?,?,?,?) RETURNING *`,
      regId, batch_id, student.id, is_offline ? 1 : 0, notes || null, req.user.id
    )

    if (amount_paid && Number(amount_paid) > 0) {
      await db.run(
        `INSERT INTO payments (registration_id,amount,mode,payment_type,payment_date,created_by)
         VALUES (?,?,?,?,CURRENT_DATE,?)`,
        reg.id, amount_paid, payment_mode || 'cash',
        Number(amount_paid) >= batch.actual_fee ? 'full' : 'partial',
        req.user.id
      )
    }

    const { neon } = require('@neondatabase/serverless')
    const sqlFn = neon(process.env.DATABASE_URL)
    const [created] = await sqlFn(
      `${REG_QUERY} WHERE r.id = $1
       GROUP BY r.id,s.name,s.age,s.phone,s.email,s.guardian_name,
         b.batch_name,b.actual_fee,b.start_date,b.end_date,b.status,ct.name`,
      [reg.id]
    )
    await logAudit(req.user.id, 'CREATE', 'registration', created.id, null, created, req.ip)
    res.status(201).json(created)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.put('/:id/cancel', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const reg = await db.get('SELECT * FROM registrations WHERE id = ?', req.params.id)
    if (!reg) return res.status(404).json({ error: 'Registration not found' })
    if (reg.status === 'cancelled') return res.status(400).json({ error: 'Registration already cancelled' })

    const { reason } = req.body
    const notes = reason ? `Cancelled: ${reason}` : 'Cancelled'

    await db.run(
      "UPDATE registrations SET status='cancelled', notes=?, updated_at=NOW() WHERE id=?",
      notes, req.params.id
    )
    await logAudit(req.user.id, 'CANCEL', 'registration', reg.id, reg, { reason }, req.ip)
    res.json({ message: 'Registration cancelled' })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
