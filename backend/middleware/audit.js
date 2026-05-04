const { db } = require('../db')

async function logAudit(userId, action, entityType, entityId, oldData = null, newData = null, ip = null) {
  try {
    await db.run(
      'INSERT INTO audit_logs (user_id,action,entity_type,entity_id,old_data,new_data,ip_address) VALUES (?,?,?,?,?,?,?)',
      userId, action, entityType, entityId,
      oldData ? JSON.stringify(oldData) : null,
      newData ? JSON.stringify(newData) : null,
      ip
    )
  } catch (err) {
    console.error('Audit log error:', err.message)
  }
}

// Helper to get IP address from request
function getIpFromRequest(req) {
  return req.headers['x-forwarded-for'] || req.connection.remoteAddress || req.ip || 'unknown'
}

// Middleware to automatically log API calls (optional usage)
function auditMiddleware(action, entityType) {
  return async (req, res, next) => {
    const originalSend = res.send
    res.send = function(data) {
      if (req.user && res.statusCode < 400) {
        try {
          const ip = getIpFromRequest(req)
          const newData = typeof data === 'string' ? JSON.parse(data) : data
          logAudit(req.user.id, action, entityType, req.params.id || null, null, newData, ip).catch(console.error)
        } catch (err) {
          console.error('Audit middleware error:', err.message)
        }
      }
      return originalSend.call(this, data)
    }
    next()
  }
}

module.exports = { logAudit, getIpFromRequest, auditMiddleware }
