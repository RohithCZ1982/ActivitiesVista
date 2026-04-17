const router = require('express').Router()
const { db, sql } = require('../db')

router.get('/batches', async (req, res) => {
  try {
    const { category, course_type_id, from, to, min_fee, max_fee } = req.query
    const conditions = ["b.status = 'open'"]
    const params = []

    if (category)       { conditions.push(`(ct.category = $${params.push(category)} OR ct.category = 'both')`) }
    if (course_type_id) { conditions.push(`b.course_type_id = $${params.push(Number(course_type_id))}`) }
    if (from)           { conditions.push(`b.start_date >= $${params.push(from)}`) }
    if (to)             { conditions.push(`b.start_date <= $${params.push(to)}`) }
    if (min_fee)        { conditions.push(`b.actual_fee >= $${params.push(Number(min_fee))}`) }
    if (max_fee)        { conditions.push(`b.actual_fee <= $${params.push(Number(max_fee))}`) }

    const rows = await sql(
      `SELECT b.id, b.batch_name, b.batch_code, b.start_date, b.end_date,
         b.time_slots, b.max_capacity, b.actual_fee, b.venue,
         ct.name as course_name, ct.description, ct.category,
         ct.age_min, ct.age_max, ct.duration_hours, ct.duration_weeks,
         ct.materials_required,
         u.name as instructor_name,
         COUNT(r.id) as enrolled,
         (b.max_capacity - COUNT(r.id)) as seats_available
       FROM batches b
       JOIN course_types ct ON b.course_type_id = ct.id
       LEFT JOIN users u ON b.instructor_id = u.id
       LEFT JOIN registrations r ON b.id = r.batch_id AND r.status = 'active'
       WHERE ${conditions.join(' AND ')}
       GROUP BY b.id,ct.name,ct.description,ct.category,ct.age_min,ct.age_max,
         ct.duration_hours,ct.duration_weeks,ct.materials_required,u.name
       HAVING (b.max_capacity - COUNT(r.id)) > 0
       ORDER BY b.start_date`,
      params
    )
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/course-types', async (req, res) => {
  try {
    const rows = await db.all(
      'SELECT id,name,category,age_min,age_max FROM course_types WHERE is_active=1 ORDER BY name'
    )
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/batches/:id', async (req, res) => {
  try {
    const [batch] = await sql(
      `SELECT b.*, ct.name as course_name, ct.description, ct.category,
         ct.age_min, ct.age_max, ct.duration_hours, ct.duration_weeks, ct.materials_required,
         u.name as instructor_name,
         COUNT(r.id) as enrolled,
         (b.max_capacity - COUNT(r.id)) as seats_available
       FROM batches b
       JOIN course_types ct ON b.course_type_id = ct.id
       LEFT JOIN users u ON b.instructor_id = u.id
       LEFT JOIN registrations r ON b.id = r.batch_id AND r.status = 'active'
       WHERE b.id = $1 AND b.status = 'open'
       GROUP BY b.id,ct.name,ct.description,ct.category,ct.age_min,ct.age_max,
         ct.duration_hours,ct.duration_weeks,ct.materials_required,u.name`,
      [Number(req.params.id)]
    )
    if (!batch) return res.status(404).json({ error: 'Batch not available for registration' })
    res.json(batch)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/register', async (req, res) => {
  try {
    const { batch_id, student_name, student_age, guardian_name, phone, email } = req.body

    if (!batch_id || !student_name || !student_age || !phone)
      return res.status(400).json({ error: 'Batch, name, age and phone are required' })

    const batch = await db.get(
      `SELECT b.*, ct.age_min, ct.age_max
       FROM batches b JOIN course_types ct ON b.course_type_id = ct.id
       WHERE b.id = ? AND b.status = 'open'`,
      batch_id
    )
    if (!batch) return res.status(404).json({ error: 'Batch not available for registration' })

    if (batch.age_min != null && student_age < batch.age_min)
      return res.status(400).json({ error: `Minimum age for this course is ${batch.age_min} years` })
    if (batch.age_max != null && student_age > batch.age_max)
      return res.status(400).json({ error: `Maximum age for this course is ${batch.age_max} years` })

    const [{ count }] = await db.all(
      "SELECT COUNT(*) as count FROM registrations WHERE batch_id = ? AND status = 'active'",
      batch_id
    )
    if (Number(count) >= batch.max_capacity)
      return res.status(400).json({ error: 'Sorry, this batch is full' })

    let student = await db.get('SELECT * FROM students WHERE phone = ?', phone.trim())
    if (!student) {
      student = await db.run(
        'INSERT INTO students (name,age,guardian_name,phone,email) VALUES (?,?,?,?,?) RETURNING *',
        student_name, student_age, guardian_name || null, phone.trim(), email || null
      )
    }

    const existing = await db.get(
      "SELECT id FROM registrations WHERE batch_id = ? AND student_id = ? AND status != 'cancelled'",
      batch_id, student.id
    )
    if (existing) return res.status(400).json({ error: 'You are already registered for this batch' })

    const regId = `REG-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`
    await db.run(
      'INSERT INTO registrations (registration_id,batch_id,student_id,is_offline) VALUES (?,?,?,0)',
      regId, batch_id, student.id
    )

    res.status(201).json({
      message: 'Registration successful!',
      registration_id: regId,
      student_name,
      batch_name: batch.batch_name,
      note: 'Please complete your payment at the studio or contact us for payment instructions.',
    })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
