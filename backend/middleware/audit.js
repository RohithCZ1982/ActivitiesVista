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

module.exports = { logAudit }
