# Vehicle Service Management System (AutoCare Pro)

**Project Type:** Full-Stack Mini Project (MCA / B.Tech)  
**Frontend:** HTML5, CSS3, JavaScript (ES6+), React.js (Vite + React Router v6)  
**Backend:** Node.js, Express.js (REST API, JWT Auth, Bcrypt Password Hashing)  
**Database:** MySQL (`vehicle_service_db`) with 10 relational tables + automatic seeding

---

## 1. Sample Login Credentials

| Role | Email Address | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Admin Login** | `admin@autocarservice.com` | `Admin@123` | Full access to all 9 modules, analytics, customers, mechanics, service pricing, and invoice generation |
| **Customer Login 1** | `rahul.sharma@gmail.com` | `Customer@123` | Customer dashboard, own vehicles, service booking, live status tracker, invoices & payments |
| **Customer Login 2** | `priya.nair@gmail.com` | `Customer@123` | Customer dashboard, own vehicles, bookings, and history |
| **Customer Login 3** | `arjun.mehta@yahoo.com` | `Customer@123` | Customer dashboard, own vehicles, bookings, and history |

*(All 10 pre-loaded sample customers use password `Customer@123`)*

---

## 2. Project Folder Structure

```text
vehicle-service-management/
├── database/
│   ├── schema.sql               # Complete DDL script creating vehicle_service_db & 10 tables
│   └── sample_data.sql          # Realistic sample records (10 customers, 10 vehicles, 5 mechanics, 8 services, 10 bookings)
├── server/
│   ├── config/
│   │   ├── db.js                # MySQL connection pool + automatic schema & seed initializer
│   │   └── seedDatabase.js      # CLI seed verification script
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── customerController.js
│   │   ├── vehicleController.js
│   │   ├── serviceController.js
│   │   ├── mechanicController.js
│   │   ├── bookingController.js
│   │   ├── billingController.js
│   │   └── historyController.js
│   ├── middleware/
│   │   ├── authMiddleware.js    # JWT token verification & role-based authorization
│   │   └── validationMiddleware.js
│   ├── models/
│   │   ├── userModel.js
│   │   ├── customerModel.js
│   │   ├── vehicleModel.js
│   │   ├── serviceModel.js
│   │   ├── mechanicModel.js
│   │   ├── bookingModel.js
│   │   ├── invoiceModel.js
│   │   └── historyModel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── customerRoutes.js
│   │   ├── vehicleRoutes.js
│   │   ├── serviceRoutes.js
│   │   ├── mechanicRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── billingRoutes.js
│   │   └── historyRoutes.js
│   ├── .env
│   ├── package.json
│   └── server.js
└── client/
    ├── src/
    │   ├── components/
    │   │   ├── StatCard.jsx
    │   │   ├── StatusBadge.jsx
    │   │   ├── Modal.jsx
    │   │   └── InvoiceModal.jsx
    │   ├── layouts/
    │   │   └── DashboardLayout.jsx
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── AdminDashboard.jsx
    │   │   ├── CustomerDashboard.jsx
    │   │   ├── CustomerManagement.jsx
    │   │   ├── VehicleManagement.jsx
    │   │   ├── ServiceManagement.jsx
    │   │   ├── ServiceBookingPage.jsx
    │   │   ├── MechanicManagement.jsx
    │   │   ├── ServiceStatusTracking.jsx
    │   │   ├── BillingPaymentsPage.jsx
    │   │   ├── ServiceHistoryPage.jsx
    │   │   └── ProfilePage.jsx
    │   ├── services/
    │   │   ├── api.js
    │   │   └── AuthContext.jsx
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## 3. REST API Endpoints Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new customer account (`users` + `customers`)
- `POST /api/auth/login` — Authenticate Admin or Customer and return JWT token
- `GET /api/auth/me` — Get current logged-in user and customer profile
- `PUT /api/auth/profile` — Update personal profile & password

### Dashboard Statistics (`/api/dashboard`)
- `GET /api/dashboard` — Role-aware dashboard KPIs, charts data, and recent bookings

### Customer Management (`/api/customers`) — *Admin Only*
- `GET /api/customers?search=` — List and search all customers with vehicle & booking counts
- `GET /api/customers/:id` — View full customer details, vehicles, and bookings
- `POST /api/customers` — Add a new customer
- `PUT /api/customers/:id` — Update customer details
- `DELETE /api/customers/:id` — Delete customer record

### Vehicle Management (`/api/vehicles`)
- `GET /api/vehicles?search=&fuelType=&vehicleType=` — List vehicles (Admin sees all; Customer sees only own vehicles)
- `POST /api/vehicles` — Add a new vehicle
- `PUT /api/vehicles/:id` — Update vehicle details
- `DELETE /api/vehicles/:id` — Delete vehicle record

### Service Catalog Management (`/api/services`)
- `GET /api/services?search=&activeOnly=` — List all 8+ service types and base prices
- `POST /api/services` — Add new service type and price (*Admin*)
- `PUT /api/services/:id` — Update service type and price (*Admin*)
- `DELETE /api/services/:id` — Delete service type (*Admin*)

### Mechanic Management (`/api/mechanics`) — *Admin*
- `GET /api/mechanics?search=&availability=` — View all mechanics, active job counts, and availability
- `POST /api/mechanics` — Add a new mechanic
- `PUT /api/mechanics/:id` — Update mechanic details and availability
- `DELETE /api/mechanics/:id` — Remove mechanic

### Service Bookings & Status Tracking (`/api/bookings`)
- `GET /api/bookings?search=&status=` — View bookings (Admin sees all; Customer sees own bookings)
- `GET /api/bookings/:id` — View single booking with itemized services
- `POST /api/bookings` — Create a new service booking and generate unique booking ID (`BK-2026-XXXX`)
- `PATCH /api/bookings/:id/status` — Update booking status (`Pending`, `Approved`, `Assigned`, `In Progress`, `Completed`, `Cancelled`), assign mechanic, and auto-sync `service_history`
- `DELETE /api/bookings/:id` — Delete booking (*Admin*)

### Billing & Payments (`/api/billing`)
- `GET /api/billing/invoices?search=&paymentStatus=` — List generated invoices
- `GET /api/billing/invoices/:id` — Get full printable invoice details
- `POST /api/billing/invoices` — Generate or update service invoice with service charges, spare parts charges, labor, discount, and GST (*Admin*)
- `POST /api/billing/invoices/:id/pay` — Record payment via `Cash`, `UPI`, or `Card` and mark invoice `Paid`
- `GET /api/billing/payments` — List payment transactions

### Service History (`/api/history`)
- `GET /api/history?search=&vehicleId=` — List completed vehicle service history records

---

## 4. Installation & Running Instructions

### Step 1: Database Setup (MySQL)
1. Open **MySQL Workbench** or terminal and run the SQL scripts (or let the backend auto-initialize them on startup):
   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/sample_data.sql
   ```
2. Update `server/.env` with your MySQL root password if applicable:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=vehicle_service_db
   JWT_SECRET=vsm_super_secret_jwt_key_2026_mca_mini_project
   ```
   *(Note: `server/config/db.js` automatically creates `vehicle_service_db`, executes `schema.sql` and `sample_data.sql` on first run, and also includes a built-in persistent SQL fallback at `database/vehicle_service_db.sqlite` so the project runs out-of-the-box even if MySQL service is offline).*

### Step 2: Run the Backend Server
```bash
cd vehicle-service-management/server
npm install
npm start
```
The backend REST API will start on **`http://localhost:5000`**.

### Step 3: Run the React Frontend
Open a second terminal:
```bash
cd vehicle-service-management/client
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.
