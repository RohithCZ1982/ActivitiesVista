require('dotenv').config()
const { neon } = require('@neondatabase/serverless')
const bcrypt = require('bcryptjs')

const sql = neon(process.env.DATABASE_URL)

// Helper: convert ? placeholders to $1, $2 ... for PostgreSQL
function toPg(query) {
  let i = 0
  return query.replace(/\?/g, () => `$${++i}`)
}

const db = {
  // Run a query, return rows array
  async all(query, ...params) {
    const rows = await sql(toPg(query), params.flat())
    return rows
  },

  // Return first row or null
  async get(query, ...params) {
    const rows = await sql(toPg(query), params.flat())
    return rows[0] || null
  },

  // Run INSERT/UPDATE/DELETE
  async run(query, ...params) {
    const rows = await sql(toPg(query), params.flat())
    return rows[0] || {}
  },

  // Raw tagged template passthrough for complex queries
  raw: sql,
}

async function initializeDatabase() {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','staff','instructor')),
      is_active SMALLINT DEFAULT 1,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS course_types (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL CHECK(category IN ('kids','adults','both')),
      age_min INTEGER,
      age_max INTEGER,
      duration_hours REAL,
      duration_weeks INTEGER,
      default_fee REAL NOT NULL DEFAULT 0,
      materials_required TEXT,
      success_threshold_fill_rate REAL DEFAULT NULL,
      success_threshold_revenue REAL DEFAULT NULL,
      is_active SMALLINT DEFAULT 1,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      created_by INTEGER REFERENCES users(id)
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS batches (
      id SERIAL PRIMARY KEY,
      course_type_id INTEGER NOT NULL REFERENCES course_types(id),
      batch_name TEXT NOT NULL,
      batch_code TEXT UNIQUE,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      time_slots TEXT DEFAULT '[]',
      max_capacity INTEGER NOT NULL,
      instructor_id INTEGER REFERENCES users(id),
      venue TEXT,
      actual_fee REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','open','in_progress','completed','cancelled')),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      created_by INTEGER REFERENCES users(id)
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS students (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      guardian_name TEXT,
      phone TEXT NOT NULL,
      email TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS registrations (
      id SERIAL PRIMARY KEY,
      registration_id TEXT UNIQUE NOT NULL,
      batch_id INTEGER NOT NULL REFERENCES batches(id),
      student_id INTEGER NOT NULL REFERENCES students(id),
      registration_date TIMESTAMP DEFAULT NOW(),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','cancelled','completed')),
      seats_booked INTEGER DEFAULT 1,
      is_offline SMALLINT DEFAULT 0,
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(batch_id, student_id)
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      registration_id INTEGER NOT NULL REFERENCES registrations(id),
      amount REAL NOT NULL,
      mode TEXT NOT NULL CHECK(mode IN ('cash','upi','card','other')),
      payment_type TEXT NOT NULL DEFAULT 'full' CHECK(payment_type IN ('full','partial','refund')),
      payment_date TEXT NOT NULL,
      transaction_reference TEXT,
      notes TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      created_by INTEGER REFERENCES users(id)
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER,
      old_data TEXT,
      new_data TEXT,
      ip_address TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS app_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW(),
      updated_by INTEGER REFERENCES users(id)
    )
  `

  const [{ count }] = await sql`SELECT COUNT(*) as count FROM users`
  if (Number(count) === 0) {
    await seedData()
  }
}

async function seedData() {
  const adminHash = bcrypt.hashSync('admin123', 10)
  const instructorHash = bcrypt.hashSync('instructor123', 10)
  const staffHash = bcrypt.hashSync('staff123', 10)

  const [admin] = await sql`INSERT INTO users(name,email,password_hash,role) VALUES('Admin User','admin@coursevista.com',${adminHash},'admin') RETURNING id`
  const [priya] = await sql`INSERT INTO users(name,email,password_hash,role) VALUES('Priya Sharma','priya@coursevista.com',${instructorHash},'instructor') RETURNING id`
  const [ravi] = await sql`INSERT INTO users(name,email,password_hash,role) VALUES('Ravi Kumar','ravi@coursevista.com',${instructorHash},'instructor') RETURNING id`
  await sql`INSERT INTO users(name,email,password_hash,role) VALUES('Staff Member','staff@coursevista.com',${staffHash},'staff')`

  const configItems = [
    ['success_threshold_fill_rate','70'], ['success_threshold_revenue','70'],
    ['marginal_threshold','50'], ['low_enrollment_alert_days','7'],
    ['low_enrollment_threshold','30'], ['currency','INR'],
    ['business_name','CourseVista Art & Craft'],
  ]
  for (const [k, v] of configItems) {
    await sql`INSERT INTO app_config(key,value) VALUES(${k},${v}) ON CONFLICT(key) DO NOTHING`
  }

  const [ct1] = await sql`INSERT INTO course_types(name,description,category,age_min,age_max,duration_hours,duration_weeks,default_fee,materials_required,created_by) VALUES('Watercolor Painting','Learn watercolor painting from basics to advanced','both',8,60,2,8,4500,'Watercolor set, brushes, paper',${admin.id}) RETURNING id`
  const [ct2] = await sql`INSERT INTO course_types(name,description,category,age_min,age_max,duration_hours,duration_weeks,default_fee,materials_required,created_by) VALUES('Clay Modelling','Creative clay modelling for young minds','kids',4,12,1.5,6,3500,'Clay, sculpting tools, apron',${admin.id}) RETURNING id`
  const [ct3] = await sql`INSERT INTO course_types(name,description,category,age_min,age_max,duration_hours,duration_weeks,default_fee,materials_required,created_by) VALUES('Pencil Sketching','Master light, shadow and form through pencil','adults',14,60,2,6,4000,'Pencil set, sketchbook, eraser',${admin.id}) RETURNING id`
  const [ct4] = await sql`INSERT INTO course_types(name,description,category,age_min,age_max,duration_hours,duration_weeks,default_fee,materials_required,created_by) VALUES('Oil Painting','Traditional oil painting on canvas','adults',16,60,3,10,6000,'Oil paints, canvas, brushes, turpentine',${admin.id}) RETURNING id`
  const [ct5] = await sql`INSERT INTO course_types(name,description,category,age_min,age_max,duration_hours,duration_weeks,default_fee,materials_required,created_by) VALUES('Kids Drawing & Colouring','Fun drawing and colouring for beginners','kids',4,10,1,4,2500,'Drawing book, crayons, colour pencils',${admin.id}) RETURNING id`

  const slots = (s) => JSON.stringify(s)
  const [b1] = await sql`INSERT INTO batches(course_type_id,batch_name,batch_code,start_date,end_date,time_slots,max_capacity,instructor_id,venue,actual_fee,status,created_by) VALUES(${ct1.id},'Watercolor Jan 2026','WC-JAN26-01','2026-01-05','2026-02-28',${slots(['Mon 4–6 PM','Wed 4–6 PM'])},15,${priya.id},'Studio A',4500,'completed',${admin.id}) RETURNING id`
  const [b2] = await sql`INSERT INTO batches(course_type_id,batch_name,batch_code,start_date,end_date,time_slots,max_capacity,instructor_id,venue,actual_fee,status,created_by) VALUES(${ct2.id},'Clay Kids Jan 2026','CK-JAN26-01','2026-01-10','2026-02-20',${slots(['Sat 10–11:30 AM'])},12,${ravi.id},'Studio B',3500,'completed',${admin.id}) RETURNING id`
  const [b3] = await sql`INSERT INTO batches(course_type_id,batch_name,batch_code,start_date,end_date,time_slots,max_capacity,instructor_id,venue,actual_fee,status,created_by) VALUES(${ct3.id},'Pencil Sketching Feb 2026','SK-FEB26-01','2026-02-01','2026-03-15',${slots(['Tue 5–7 PM','Thu 5–7 PM'])},10,${priya.id},'Studio A',4000,'completed',${admin.id}) RETURNING id`
  const [b4] = await sql`INSERT INTO batches(course_type_id,batch_name,batch_code,start_date,end_date,time_slots,max_capacity,instructor_id,venue,actual_fee,status,created_by) VALUES(${ct1.id},'Watercolor Apr 2026','WC-APR26-01','2026-04-01','2026-05-30',${slots(['Mon 4–6 PM','Wed 4–6 PM'])},15,${priya.id},'Studio A',4500,'in_progress',${admin.id}) RETURNING id`
  const [b5] = await sql`INSERT INTO batches(course_type_id,batch_name,batch_code,start_date,end_date,time_slots,max_capacity,instructor_id,venue,actual_fee,status,created_by) VALUES(${ct5.id},'Kids Drawing Apr 2026','KD-APR26-01','2026-04-05','2026-05-03',${slots(['Sat 9–10 AM','Sun 9–10 AM'])},20,${ravi.id},'Studio B',2500,'in_progress',${admin.id}) RETURNING id`
  await sql`INSERT INTO batches(course_type_id,batch_name,batch_code,start_date,end_date,time_slots,max_capacity,instructor_id,venue,actual_fee,status,created_by) VALUES(${ct4.id},'Oil Painting May 2026','OP-MAY26-01','2026-05-05','2026-07-14',${slots(['Tue 3–6 PM','Thu 3–6 PM'])},8,${priya.id},'Studio A',6000,'open',${admin.id})`
  await sql`INSERT INTO batches(course_type_id,batch_name,batch_code,start_date,end_date,time_slots,max_capacity,instructor_id,venue,actual_fee,status,created_by) VALUES(${ct2.id},'Clay Kids May 2026','CK-MAY26-01','2026-05-10','2026-06-21',${slots(['Sat 10–11:30 AM'])},12,${ravi.id},'Studio B',3500,'open',${admin.id})`

  const studentData = [
    ['Arjun Patel',10,'Ramesh Patel','9876543210','ramesh.patel@email.com'],
    ['Sneha Verma',25,null,'9876543211','sneha.v@email.com'],
    ['Rohan Mehta',8,'Suresh Mehta','9876543212','suresh.m@email.com'],
    ['Priya Nair',30,null,'9876543213','priya.nair@email.com'],
    ['Kavya Singh',12,'Anil Singh','9876543214','anil.s@email.com'],
    ['Aditya Joshi',18,null,'9876543215','aditya.j@email.com'],
    ['Meera Krishnan',35,null,'9876543216','meera.k@email.com'],
    ['Sahil Gupta',9,'Rajesh Gupta','9876543217','rajesh.g@email.com'],
    ['Tanvi Desai',22,null,'9876543218','tanvi.d@email.com'],
    ['Vikram Reddy',40,null,'9876543219','vikram.r@email.com'],
    ['Ananya Kumar',7,'Mohan Kumar','9876543220','mohan.k@email.com'],
    ['Ishaan Shah',15,null,'9876543221','ishaan.s@email.com'],
    ['Deepika Pillai',28,null,'9876543222','deepika.p@email.com'],
    ['Harsh Malhotra',6,'Vivek Malhotra','9876543223','vivek.m@email.com'],
    ['Sanya Kapoor',19,null,'9876543224','sanya.k@email.com'],
  ]
  const sIds = []
  for (const [name, age, guardian, phone, email] of studentData) {
    const [s] = await sql`INSERT INTO students(name,age,guardian_name,phone,email) VALUES(${name},${age},${guardian},${phone},${email}) RETURNING id`
    sIds.push(s.id)
  }

  let regNum = 1
  const makeReg = async (batchId, studentIdx, date, status, amount, mode) => {
    const regId = `REG-${String(regNum++).padStart(5,'0')}`
    try {
      const [r] = await sql`INSERT INTO registrations(registration_id,batch_id,student_id,registration_date,status,seats_booked,is_offline,created_by) VALUES(${regId},${batchId},${sIds[studentIdx]},${date},${status},1,0,${admin.id}) RETURNING id`
      await sql`INSERT INTO payments(registration_id,amount,mode,payment_type,payment_date,created_by) VALUES(${r.id},${amount},${mode},'full',${date},${admin.id})`
    } catch (_) { /* skip duplicates */ }
  }

  // Batch 1 – 12/15 = 80% fill → SUCCESS
  for (const [i, dt, md] of [[0,'2025-12-28','upi'],[1,'2025-12-29','cash'],[2,'2025-12-30','upi'],[3,'2026-01-02','upi'],[5,'2026-01-03','cash'],[6,'2026-01-04','card'],[8,'2026-01-05','upi'],[9,'2026-01-05','cash'],[11,'2026-01-06','upi'],[12,'2026-01-07','upi'],[14,'2026-01-08','cash'],[4,'2026-01-09','upi']]) await makeReg(b1.id, i, dt, 'completed', 4500, md)
  // Batch 2 – 8/12 = 67% fill → MARGINAL
  for (const [i, dt, md] of [[0,'2026-01-05','cash'],[2,'2026-01-05','upi'],[4,'2026-01-06','cash'],[7,'2026-01-06','upi'],[10,'2026-01-07','cash'],[13,'2026-01-07','upi'],[1,'2026-01-08','cash'],[3,'2026-01-08','upi']]) await makeReg(b2.id, i, dt, 'completed', 3500, md)
  // Batch 3 – 4/10 = 40% fill → FAILURE
  for (const [i, dt, md] of [[1,'2026-01-28','upi'],[8,'2026-01-29','cash'],[12,'2026-01-30','upi'],[14,'2026-01-31','card']]) await makeReg(b3.id, i, dt, 'completed', 4000, md)
  // Batch 4 – 10/15 active
  for (const [i, dt, md] of [[0,'2026-03-25','upi'],[1,'2026-03-25','cash'],[2,'2026-03-26','upi'],[3,'2026-03-26','upi'],[4,'2026-03-27','cash'],[5,'2026-03-27','card'],[6,'2026-03-28','upi'],[7,'2026-03-28','cash'],[8,'2026-03-29','upi'],[9,'2026-03-29','upi']]) await makeReg(b4.id, i, dt, 'active', 4500, md)
  // Batch 5 – 14/20 active
  for (const [i, dt, md] of [[0,'2026-03-30','cash'],[2,'2026-03-30','upi'],[4,'2026-03-30','cash'],[7,'2026-03-31','upi'],[10,'2026-03-31','cash'],[13,'2026-03-31','upi'],[1,'2026-04-01','cash'],[3,'2026-04-01','upi'],[5,'2026-04-01','card'],[6,'2026-04-02','upi'],[8,'2026-04-02','cash'],[9,'2026-04-02','upi'],[11,'2026-04-03','cash'],[12,'2026-04-03','upi']]) await makeReg(b5.id, i, dt, 'active', 2500, md)

  console.log('✅ Database seeded with sample data')
}

module.exports = { db, sql, initializeDatabase }
