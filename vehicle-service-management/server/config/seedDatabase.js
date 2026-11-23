const { initializeDatabase, getPool, getEngineType } = require('./db');

async function runSeed() {
  try {
    console.log('Starting database initialization and seeding...');
    await initializeDatabase();
    const db = await getPool();
    const [users] = await db.execute('SELECT COUNT(*) AS count FROM users');
    const [customers] = await db.execute('SELECT COUNT(*) AS count FROM customers');
    const [vehicles] = await db.execute('SELECT COUNT(*) AS count FROM vehicles');
    const [mechanics] = await db.execute('SELECT COUNT(*) AS count FROM mechanics');
    const [services] = await db.execute('SELECT COUNT(*) AS count FROM services');
    const [bookings] = await db.execute('SELECT COUNT(*) AS count FROM bookings');

    console.log('====================================================');
    console.log(`Database Engine : ${getEngineType()}`);
    console.log(`Users           : ${users[0].count}`);
    console.log(`Customers       : ${customers[0].count}`);
    console.log(`Vehicles        : ${vehicles[0].count}`);
    console.log(`Mechanics       : ${mechanics[0].count}`);
    console.log(`Service Types   : ${services[0].count}`);
    console.log(`Bookings        : ${bookings[0].count}`);
    console.log('====================================================');
    console.log('Admin Login     : admin@autocarservice.com / Admin@123');
    console.log('Customer Login  : rahul.sharma@gmail.com / Customer@123');
    console.log('====================================================');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

runSeed();
