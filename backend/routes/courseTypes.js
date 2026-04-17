const router = require('express').Router()
const { db } = require('../db')
const { authenticate, requireRole } = require('../middleware/auth')
const { logAudit } = require('../middleware/audit')

router.get('/', authenticate, async (req, res) => {
  try {
    const rows = await db.all(`
      SELECT ct.*, u.name as created_by_name
      FROM course_types ct
      LEFT JOIN users u ON ct.created_by = u.id
      WHERE ct.is_active = 1
      ORDER BY ct.name
    `)
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/:id', authenticate, async (req, res) => {
  try {
    const ct = await db.get('SELECT * FROM course_types WHERE id = ?', req.params.id)
    if (!ct) return res.status(404).json({ error: 'Course type not found' })
    res.json(ct)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const { name, description, category, age_min, age_max, duration_hours, duration_weeks,
      default_fee, materials_required, success_threshold_fill_rate, success_threshold_revenue } = req.body

    if (!name || !category || default_fee == null)
      return res.status(400).json({ error: 'Name, category, and default fee are required' })
    if (!['kids', 'adults', 'both'].includes(category))
      return res.status(400).json({ error: 'Category must be kids, adults, or both' })

    const row = await db.run(`
      INSERT INTO course_types (name,description,category,age_min,age_max,duration_hours,
        duration_weeks,default_fee,materials_required,success_threshold_fill_rate,
        success_threshold_revenue,created_by)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *`,
      name, description || null, category,
      age_min || null, age_max || null,
      duration_hours || null, duration_weeks || null,
      default_fee, materials_required || null,
      success_threshold_fill_rate || null, success_threshold_revenue || null,
      req.user.id
    )
    await logAudit(req.user.id, 'CREATE', 'course_type', row.id, null, row, req.ip)
    res.status(201).json(row)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.put('/:id', authenticate, requireRole('admin', 'staff'), async (req, res) => {
  try {
    const old = await db.get('SELECT * FROM course_types WHERE id = ?', req.params.id)
    if (!old) return res.status(404).json({ error: 'Course type not found' })

    const { name, description, category, age_min, age_max, duration_hours, duration_weeks,
      default_fee, materials_required, success_threshold_fill_rate, success_threshold_revenue } = req.body

    const updated = await db.run(`
      UPDATE course_types SET name=?,description=?,category=?,age_min=?,age_max=?,
        duration_hours=?,duration_weeks=?,default_fee=?,materials_required=?,
        success_threshold_fill_rate=?,success_threshold_revenue=?,updated_at=NOW()
      WHERE id=? RETURNING *`,
      name ?? old.name, description ?? old.description, category ?? old.category,
      age_min ?? old.age_min, age_max ?? old.age_max,
      duration_hours ?? old.duration_hours, duration_weeks ?? old.duration_weeks,
      default_fee ?? old.default_fee, materials_required ?? old.materials_required,
      success_threshold_fill_rate ?? old.success_threshold_fill_rate,
      success_threshold_revenue ?? old.success_threshold_revenue,
      req.params.id
    )
    await logAudit(req.user.id, 'UPDATE', 'course_type', updated.id, old, updated, req.ip)
    res.json(updated)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const ct = await db.get('SELECT * FROM course_types WHERE id = ?', req.params.id)
    if (!ct) return res.status(404).json({ error: 'Course type not found' })

    const [{ count }] = await db.all('SELECT COUNT(*) as count FROM batches WHERE course_type_id = ?', req.params.id)
    if (Number(count) > 0)
      return res.status(400).json({ error: `Cannot delete "${ct.name}" — it has ${count} batch(es). Remove those batches first.` })

    await db.run('DELETE FROM course_types WHERE id=?', req.params.id)
    await logAudit(req.user.id, 'DELETE', 'course_type', ct.id, ct, null, req.ip)
    res.json({ message: 'Course type deleted' })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
