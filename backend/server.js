require('dotenv').config()
const express = require('express')
const cors = require('cors')
const { initializeDatabase } = require('./db')

const app = express()
const PORT = process.env.PORT || 3001

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.FRONTEND_URL,
].filter(Boolean)
app.use(cors({ origin: allowedOrigins }))
app.use(express.json())

app.use('/api/auth', require('./routes/auth'))
app.use('/api/course-types', require('./routes/courseTypes'))
app.use('/api/batches', require('./routes/batches'))
app.use('/api/registrations', require('./routes/registrations'))
app.use('/api/payments', require('./routes/payments'))
app.use('/api/reports', require('./routes/reports'))
app.use('/api/config', require('./routes/config'))
app.use('/api/users', require('./routes/users'))
app.use('/api/public', require('./routes/public'))

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }))

app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ error: 'Internal server error' })
})

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🎨 CourseVista API running on http://localhost:${PORT}`)
      console.log(`\nDefault credentials:`)
      console.log(`  Admin:      admin@coursevista.com  / admin123`)
      console.log(`  Staff:      staff@coursevista.com  / staff123`)
      console.log(`  Instructor: priya@coursevista.com  / instructor123\n`)
    })
  })
  .catch(err => {
    console.error('❌ Failed to initialize database:', err.message)
    process.exit(1)
  })
