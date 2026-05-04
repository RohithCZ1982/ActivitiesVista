const router = require('express').Router()
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { db } = require('../db')
const { authenticate, JWT_SECRET } = require('../middleware/auth')
const { logAudit } = require('../middleware/audit')

function getIpAddress(req) {
  return req.headers['x-forwarded-for'] || req.connection.remoteAddress || req.ip || 'unknown'
}

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const ip = getIpAddress(req)
    
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' })

    const user = await db.get('SELECT * FROM users WHERE email = ? AND is_active = 1', email.trim().toLowerCase())
    if (!user) {
      // Log failed login attempt
      await logAudit(null, 'login_failed', 'auth', null, { email: email.trim().toLowerCase(), reason: 'user_not_found' }, null, ip)
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const valid = bcrypt.compareSync(password, user.password_hash)
    if (!valid) {
      // Log failed login attempt
      await logAudit(user.id, 'login_failed', 'auth', null, { email: user.email, reason: 'invalid_password' }, null, ip)
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    )
    
    // Log successful login
    await logAudit(user.id, 'login_success', 'auth', user.id, null, { name: user.name, email: user.email, role: user.role }, ip)
    
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await db.get('SELECT id,name,email,role FROM users WHERE id = ?', req.user.id)
    res.json(user)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/me/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords required' })
    if (newPassword.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' })

    const user = await db.get('SELECT * FROM users WHERE id = ?', req.user.id)
    if (!bcrypt.compareSync(currentPassword, user.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect' })
    }
    const hash = bcrypt.hashSync(newPassword, 10)
    await db.run('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?', hash, req.user.id)
    res.json({ message: 'Password updated successfully' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get audit logs (admin only)
router.get('/audit-logs', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' })
    }
    
    const { type = 'all', days = 30, limit = 100 } = req.query
    let query = `
      SELECT 
        a.id, a.user_id, a.action, a.entity_type, a.entity_id, 
        a.old_data, a.new_data, a.ip_address, a.created_at,
        u.name as user_name, u.email as user_email
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      WHERE a.created_at >= NOW() - INTERVAL '${parseInt(days)} days'
    `
    
    if (type !== 'all') {
      query += ` AND a.action = '${type}'`
    }
    
    query += ` ORDER BY a.created_at DESC LIMIT ${Math.min(parseInt(limit), 1000)}`
    
    const logs = await db.all(query)
    res.json(logs)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get user access summary (admin only)
router.get('/access-summary', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' })
    }
    
    const { days = 30 } = req.query
    
    const summary = await db.all(`
      SELECT 
        u.id, u.name, u.email, u.role,
        COUNT(CASE WHEN a.action LIKE 'login%' THEN 1 END) as total_logins,
        COUNT(CASE WHEN a.action = 'login_success' THEN 1 END) as successful_logins,
        COUNT(CASE WHEN a.action = 'login_failed' THEN 1 END) as failed_logins,
        COUNT(CASE WHEN a.action = 'login_success' THEN 1 END) as actions_performed,
        MAX(a.created_at) as last_access,
        COUNT(DISTINCT DATE(a.created_at)) as active_days
      FROM users u
      LEFT JOIN audit_logs a ON u.id = a.user_id AND a.created_at >= NOW() - INTERVAL '${parseInt(days)} days'
      GROUP BY u.id, u.name, u.email, u.role
      ORDER BY MAX(a.created_at) DESC
    `)
    
    res.json(summary)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
