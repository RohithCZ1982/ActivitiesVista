const router = require('express').Router()
const { db } = require('../db')
const { authenticate, requireRole } = require('../middleware/auth')

router.get('/', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const rows = await db.all('SELECT key, value FROM app_config ORDER BY key')
    const config = Object.fromEntries(rows.map(r => [r.key, r.value]))
    res.json(config)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.put('/', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const updates = req.body
    for (const [key, value] of Object.entries(updates)) {
      await db.run(
        'INSERT INTO app_config (key,value,updated_at,updated_by) VALUES (?,?,NOW(),?) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=NOW(),updated_by=EXCLUDED.updated_by',
        key, String(value), req.user.id
      )
    }
    res.json({ message: 'Configuration updated' })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
