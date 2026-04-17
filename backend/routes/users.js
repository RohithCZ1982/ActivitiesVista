const router = require('express').Router()
const bcrypt = require('bcryptjs')
const { db } = require('../db')
const { authenticate, requireRole } = require('../middleware/auth')

router.get('/', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const users = await db.all(
      'SELECT id,name,email,role,is_active,created_at FROM users ORDER BY name'
    )
    res.json(users)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/instructors', authenticate, async (req, res) => {
  try {
    const users = await db.all(
      "SELECT id,name,email FROM users WHERE role='instructor' AND is_active=1 ORDER BY name"
    )
    res.json(users)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { name, email, password, role } = req.body
    if (!name || !email || !password || !role)
      return res.status(400).json({ error: 'Name, email, password and role are required' })
    if (!['admin', 'staff', 'instructor'].includes(role))
      return res.status(400).json({ error: 'Invalid role' })
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' })

    const existing = await db.get('SELECT id FROM users WHERE email = ?', email.toLowerCase())
    if (existing) return res.status(400).json({ error: 'Email already registered' })

    const hash = bcrypt.hashSync(password, 10)
    const user = await db.run(
      'INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?) RETURNING id,name,email,role,is_active,created_at',
      name, email.toLowerCase(), hash, role
    )
    res.status(201).json(user)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.put('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { name, email, role, is_active } = req.body
    const user = await db.get('SELECT * FROM users WHERE id = ?', req.params.id)
    if (!user) return res.status(404).json({ error: 'User not found' })

    if (email && email !== user.email) {
      const existing = await db.get(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        email.toLowerCase(), req.params.id
      )
      if (existing) return res.status(400).json({ error: 'Email already in use' })
    }

    const updated = await db.run(
      `UPDATE users SET name=?,email=?,role=?,is_active=?,updated_at=NOW()
       WHERE id=? RETURNING id,name,email,role,is_active,created_at`,
      name || user.name,
      email ? email.toLowerCase() : user.email,
      role  || user.role,
      is_active !== undefined ? (is_active ? 1 : 0) : user.is_active,
      req.params.id
    )
    res.json(updated)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.put('/:id/reset-password', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { newPassword } = req.body
    if (!newPassword || newPassword.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    const hash = bcrypt.hashSync(newPassword, 10)
    await db.run(
      'UPDATE users SET password_hash=?,updated_at=NOW() WHERE id=?',
      hash, req.params.id
    )
    res.json({ message: 'Password reset successfully' })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
