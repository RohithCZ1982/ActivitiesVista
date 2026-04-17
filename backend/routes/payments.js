const router = require('express').Router()
const { db } = require('../db')
const { authenticate, requireRole } = require('../middleware/auth')
const { logAudit } = require('../middleware/audit')

const PAY_QUERY = `
  SELECT p.*, r.registration_id as reg_ref, s.name as student_name,
    b.batch_name, ct.name as course_name
  FROM payments p
  JOIN registrations r ON p.registration_id = r.id
  JOIN students s ON r.student_id = s.id
  JOIN batches b ON r.batch_id = b.id
  JOIN course_types ct ON b.course_type_id = ct.id
`

router.get('/', authenticate, async (req, res) => {
  try {
    const { registration_id, batch_id } = req.query
    const conditions = ['1=1']
    const params = []

    if (registration_id) { conditions.push(`p.registration_id = $${params.push(Number(registration_id))}`) }
    if (batch_id)        { conditions.push(`r.batch_id = $${params.push(Number(batch_id))}`) }

    const { neon } = require('@neondatabase/serverless')
    const sql = neon(process.env.DATABASE_URL)
    const rows = await sql(
      `${PAY_QUERY} WHERE ${conditions.join(' AND ')} ORDER BY p.payment_date DESC, p.created_at DESC`,
      params
    )
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/:id', authenticate, async (req, res) => {
  try {
    const { neon } = require('@neondatabase/serverless')
    const sql = neon(process.env.DATABASE_URL)
    const [payment] = await sql(`${PAY_QUERY} WHERE p.id = $1`, [Number(req.params.id)])
    if (!payment) return res.status(404).json({ error: 'Payment not found' })
    res.json(payment)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const { registration_id, amount, mode, payment_type, payment_date, transaction_reference, notes } = req.body

    if (!registration_id || !amount || !mode)
      return res.status(400).json({ error: 'Registration ID, amount, and payment mode are required' })
    if (Number(amount) <= 0) return res.status(400).json({ error: 'Amount must be greater than 0' })

    const reg = await db.get('SELECT * FROM registrations WHERE id = ?', registration_id)
    if (!reg) return res.status(404).json({ error: 'Registration not found' })
    if (reg.status === 'cancelled')
      return res.status(400).json({ error: 'Cannot add payment to cancelled registration' })

    const row = await db.run(
      `INSERT INTO payments (registration_id,amount,mode,payment_type,payment_date,
         transaction_reference,notes,created_by)
       VALUES (?,?,?,?,?,?,?,?) RETURNING *`,
      registration_id, amount, mode, payment_type || 'full',
      payment_date || new Date().toISOString().split('T')[0],
      transaction_reference || null, notes || null, req.user.id
    )
    await logAudit(req.user.id, 'CREATE', 'payment', row.id, null, row, req.ip)
    res.status(201).json(row)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const payment = await db.get('SELECT * FROM payments WHERE id = ?', req.params.id)
    if (!payment) return res.status(404).json({ error: 'Payment not found' })
    await db.run('DELETE FROM payments WHERE id = ?', req.params.id)
    await logAudit(req.user.id, 'DELETE', 'payment', payment.id, payment, null, req.ip)
    res.json({ message: 'Payment deleted' })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
