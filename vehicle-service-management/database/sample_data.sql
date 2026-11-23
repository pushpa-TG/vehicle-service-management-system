-- ============================================================
-- Vehicle Service Management System - Realistic Sample Data
-- Database: vehicle_service_db
-- ============================================================
-- Default Credentials:
--   Admin Login:    admin@autocarservice.com    / Admin@123
--   Customer Login: rahul.sharma@gmail.com      / Customer@123
--   (All 10 sample customers use password: Customer@123)
-- ============================================================

USE vehicle_service_db;

-- 1. Insert Users (1 Admin + 10 Customers)
-- Password hash below for 'Admin@123':    $2a$10$wI7vO1pG9yH8xJ2kL5mN6.qR3sT4uV5wX6yZ7aB8cD9eF0gH1iJ2k
-- Note: The Node.js server seed/init script automatically synchronizes valid bcrypt hashes on startup.
INSERT INTO users (id, name, email, password_hash, phone, role, status) VALUES
(1,  'Vikram Deshmukh (Admin)', 'admin@autocarservice.com', '$2b$10$EPB7.gZaF2mY1tL0kP3rOu6xJ9vW4cN8qM5zR2yT7uV1wX3yZ5aB6', '9876543210', 'admin', 'active'),
(2,  'Rahul Sharma',            'rahul.sharma@gmail.com',   '$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9820112233', 'customer', 'active'),
(3,  'Priya Nair',              'priya.nair@gmail.com',     '$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9845223344', 'customer', 'active'),
(4,  'Arjun Mehta',             'arjun.mehta@yahoo.com',    '$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9811334455', 'customer', 'active'),
(5,  'Sneha Kulkarni',          'sneha.kulkarni@gmail.com', '$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9765445566', 'customer', 'active'),
(6,  'Karthik Reddy',           'karthik.reddy@outlook.com','$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9900556677', 'customer', 'active'),
(7,  'Ananya Verma',            'ananya.verma@gmail.com',   '$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9833667788', 'customer', 'active'),
(8,  'Rohan Joshi',             'rohan.joshi@gmail.com',    '$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9881778899', 'customer', 'active'),
(9,  'Meera Krishnan',          'meera.krishnan@gmail.com', '$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9444889900', 'customer', 'active'),
(10, 'Siddharth Malhotra',      'siddharth.m@gmail.com',    '$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9819990011', 'customer', 'active'),
(11, 'Divya Iyer',              'divya.iyer@gmail.com',     '$2b$10$K9pL2mN5qR8sT1uV4wX7yO3aB6cD9eF2gH5iJ8kL1mN4pQ7rS0tU2', '9840101122', 'customer', 'active');

-- 2. Insert 10 Customers
INSERT INTO customers (id, user_id, customer_code, name, email, phone, address, city) VALUES
(1,  2,  'CUST-1001', 'Rahul Sharma',       'rahul.sharma@gmail.com',    '9820112233', '402, Palm Grove Residency, Andheri West',     'Mumbai'),
(2,  3,  'CUST-1002', 'Priya Nair',         'priya.nair@gmail.com',      '9845223344', '18, Indiranagar 100 Feet Road, HAL 2nd Stage', 'Bengaluru'),
(3,  4,  'CUST-1003', 'Arjun Mehta',        'arjun.mehta@yahoo.com',     '9811334455', 'B-74, Greater Kailash Part II',               'New Delhi'),
(4,  5,  'CUST-1004', 'Sneha Kulkarni',     'sneha.kulkarni@gmail.com',  '9765445566', '12, Prabhat Road, Deccan Gymkhana',           'Pune'),
(5,  6,  'CUST-1005', 'Karthik Reddy',      'karthik.reddy@outlook.com', '9900556677', 'Plot 55, Jubilee Hills Road No. 36',          'Hyderabad'),
(6,  7,  'CUST-1006', 'Ananya Verma',       'ananya.verma@gmail.com',    '9833667788', '903, Sea Breeze Tower, Worli',                'Mumbai'),
(7,  8,  'CUST-1007', 'Rohan Joshi',        'rohan.joshi@gmail.com',     '9881778899', '24, Koregaon Park Lane 5',                    'Pune'),
(8,  9,  'CUST-1008', 'Meera Krishnan',     'meera.krishnan@gmail.com',  '9444889900', '45, Besant Nagar 4th Main Road',              'Chennai'),
(9,  10, 'CUST-1009', 'Siddharth Malhotra', 'siddharth.m@gmail.com',     '9819990011', 'C-110, DLF Phase 4, Sector 28',               'Gurugram'),
(10, 11, 'CUST-1010', 'Divya Iyer',         'divya.iyer@gmail.com',      '9840101122', '78, Anna Nagar East, 2nd Avenue',             'Chennai');

-- 3. Insert 10 Vehicles
INSERT INTO vehicles (id, customer_id, registration_number, brand, model, vehicle_type, manufacturing_year, fuel_type, color, mileage_km) VALUES
(1,  1,  'MH-02-FQ-4512', 'Hyundai',       'Creta SX(O)',       'SUV',       2023, 'Petrol',   'Titan Grey',    24500),
(2,  2,  'KA-01-MJ-8821', 'Maruti Suzuki', 'Baleno Alpha',      'Hatchback', 2022, 'Petrol',   'Nexa Blue',     31200),
(3,  3,  'DL-03-CA-9014', 'Honda',         'City ZX CVT',       'Sedan',     2021, 'Petrol',   'Platinum White',42800),
(4,  4,  'MH-12-DE-3390', 'Tata',          'Nexon EV Empowered','SUV',       2024, 'Electric', 'Pristine White',14200),
(5,  5,  'TS-09-UB-7745', 'Mahindra',      'XUV700 AX7',        'SUV',       2023, 'Diesel',   'Midnight Black',29600),
(6,  6,  'MH-01-AB-6632', 'Kia',           'Seltos GTX+',       'SUV',       2022, 'Diesel',   'Intense Red',   36400),
(7,  7,  'MH-14-GH-5120', 'Toyota',        'Innova Hycross VX', 'MUV',       2024, 'Hybrid',   'Silver Metallic',18900),
(8,  8,  'TN-07-BK-2209', 'Volkswagen',    'Virtus GT Plus',    'Sedan',     2023, 'Petrol',   'Wild Cherry Red',21300),
(9,  9,  'HR-26-DK-7890', 'Skoda',         'Slavia Style',      'Sedan',     2022, 'Petrol',   'Crystal Blue',  38700),
(10, 10, 'TN-09-CQ-1188', 'Hyundai',       'i20 N Line',        'Hatchback', 2023, 'Petrol',   'Thunder Blue',  19400);

-- 4. Insert 5 Mechanics
INSERT INTO mechanics (id, mechanic_code, name, phone, email, specialization, experience_years, availability, hourly_rate) VALUES
(1, 'MECH-01', 'Rajesh Vishwakarma', '9701112233', 'rajesh.v@autocarservice.com', 'Engine & Transmission Specialist', 11, 'Available', 650.00),
(2, 'MECH-02', 'Suresh Sawant',      '9702223344', 'suresh.s@autocarservice.com', 'Electrical, Battery & AC Diagnostics', 8, 'Busy',      550.00),
(3, 'MECH-03', 'Mohammed Irfan',     '9703334455', 'irfan.m@autocarservice.com',  'Brakes, Suspension & Wheel Alignment', 9, 'Available', 600.00),
(4, 'MECH-04', 'Deepak Patwardhan',  '9704445566', 'deepak.p@autocarservice.com', 'Periodic Maintenance & Oil Service',   6, 'Busy',      450.00),
(5, 'MECH-05', 'Ganesh Chavan',      '9705556677', 'ganesh.c@autocarservice.com', 'Detailing, Washing & Body Care',       5, 'Available', 400.00);

-- 5. Insert 8 Required Service Types
INSERT INTO services (id, service_code, service_name, category, description, base_price, estimated_duration_mins, is_active) VALUES
(1, 'SRV-001', 'General Service',     'Periodic Maintenance', 'Comprehensive 40-point vehicle inspection, fluid top-ups, filter cleaning, and diagnostic scan.', 2499.00, 180, 1),
(2, 'SRV-002', 'Oil Change',          'Lubrication',          'Complete synthetic engine oil flush, oil filter replacement, and drain plug washer change.',      1499.00,  60, 1),
(3, 'SRV-003', 'Engine Repair',       'Mechanical',           'Engine tuning, timing belt inspection, spark plug replacement, injector cleaning & diagnostics.', 5499.00, 300, 1),
(4, 'SRV-004', 'Brake Repair',        'Safety & Brakes',      'Front/rear brake pad replacement, disc skimming, caliper greasing, and DOT-4 brake fluid bleed.',1899.00,  90, 1),
(5, 'SRV-005', 'Tyre Replacement',    'Wheels & Tyres',       'Tyre mounting, automated wheel balancing, 3D laser wheel alignment, and valve replacement.',      3200.00,  75, 1),
(6, 'SRV-006', 'Battery Replacement', 'Electrical',           'Battery load testing, alternator output check, terminal anti-corrosion coating & installation.',   4200.00,  45, 1),
(7, 'SRV-007', 'AC Repair',           'Climate Control',      'AC refrigerant R134a recharge, compressor oil top-up, condenser cleaning, and cabin filter swap.',2199.00, 120, 1),
(8, 'SRV-008', 'Washing and Cleaning','Detailing',            'High-pressure foam exterior wash, underbody degreasing, interior vacuuming, and dashboard polish.', 699.00,  60, 1);

-- 6. Insert 10 Service Bookings across all 6 statuses
INSERT INTO bookings (id, booking_code, customer_id, vehicle_id, mechanic_id, service_date, preferred_time, problem_description, status, admin_remarks, estimated_cost) VALUES
(1,  'BK-2026-1001', 1,  1,  1,    '2026-10-15', '09:30 AM', 'Periodic 25,000 km general service and synthetic engine oil change required.', 'Completed',   'Service completed on time. All filters changed.', 3998.00),
(2,  'BK-2026-1002', 2,  2,  3,    '2026-10-20', '10:30 AM', 'Squeaking sound when applying brakes at city speeds; needs brake inspection and wash.', 'Completed', 'Front brake pads replaced and foam wash completed.', 2598.00),
(3,  'BK-2026-1003', 3,  3,  2,    '2026-10-28', '11:00 AM', 'AC cooling is weak during afternoon drives; please check refrigerant gas and filter.', 'Completed', 'AC gas recharged and cabin filter replaced.', 2199.00),
(4,  'BK-2026-1004', 4,  4,  5,    '2026-11-02', '02:00 PM', 'Full interior and exterior washing, cleaning, and general inspection.', 'Completed', 'Completed thorough detailing and multi-point check.', 3198.00),
(5,  'BK-2026-1005', 5,  5,  1,    '2026-11-08', '09:00 AM', 'Engine vibration at idle and slight drop in pickup; also need oil change.', 'Completed', 'Fuel injectors cleaned, spark/glow plugs checked, oil changed.', 6998.00),
(6,  'BK-2026-1006', 6,  6,  2,    '2026-11-16', '10:00 AM', 'Car hesitates on morning cold start; battery is 3.5 years old.', 'In Progress', 'Battery testing and replacement underway in Bay 2.', 4200.00),
(7,  'BK-2026-1007', 7,  7,  4,    '2026-11-17', '11:30 AM', 'Routine general service and exterior foam wash before highway family trip.', 'In Progress', 'Mechanic Deepak currently performing 40-point check.', 3198.00),
(8,  'BK-2026-1008', 8,  8,  3,    '2026-11-18', '10:00 AM', 'Front left tyre worn on outer edge; need tyre replacement and 3D alignment.', 'Assigned', 'Assigned to Mohammed Irfan for tomorrow morning slot.', 3200.00),
(9,  'BK-2026-1009', 9,  9,  NULL, '2026-11-19', '03:00 PM', 'Brake pedal feels spongy and AC blower airflow is low.', 'Approved', 'Booking approved; mechanic will be assigned shortly.', 4098.00),
(10, 'BK-2026-1010', 1,  1,  NULL, '2026-11-21', '10:30 AM', 'Complete exterior washing and interior dry-cleaning before weekend event.', 'Pending', 'Awaiting admin confirmation.', 699.00);

-- 7. Insert Booking Services (Mapping bookings to selected services)
INSERT INTO booking_services (booking_id, service_id, service_price, notes) VALUES
(1,  1, 2499.00, 'Standard 40-point General Service'),
(1,  2, 1499.00, 'Fully Synthetic 5W-30 Oil Change'),
(2,  4, 1899.00, 'Front Brake Pad & Disc Servicing'),
(2,  8,  699.00, 'Exterior Foam Wash & Vacuum'),
(3,  7, 2199.00, 'AC Gas Refill & Condenser Cleaning'),
(4,  1, 2499.00, 'EV General Inspection & Suspension Check'),
(4,  8,  699.00, 'Premium Interior & Exterior Cleaning'),
(5,  3, 5499.00, 'Engine Diagnostics & Injector Overhaul'),
(5,  2, 1499.00, 'Diesel Synthetic Oil & Filter Change'),
(6,  6, 4200.00, 'Exide 60Ah Battery Replacement'),
(7,  1, 2499.00, 'General Service'),
(7,  8,  699.00, 'Washing and Cleaning'),
(8,  5, 3200.00, 'Tyre Replacement & 3D Alignment'),
(9,  4, 1899.00, 'Brake Repair'),
(9,  7, 2199.00, 'AC Repair'),
(10, 8,  699.00, 'Washing and Cleaning');

-- 8. Insert Invoices for Completed & In-Progress Bookings
INSERT INTO invoices (id, invoice_number, booking_id, customer_id, vehicle_id, service_charges, spare_parts_details, spare_parts_charges, labor_charges, discount_amount, tax_amount, total_amount, payment_status, issued_date, notes) VALUES
(1, 'INV-2026-501', 1, 1, 1, 3998.00, 'OEM Air Filter (Rs. 450), Oil Filter Element (Rs. 350), Windshield Washer Pouch (Rs. 100)', 900.00, 400.00, 200.00, 458.82, 5556.82, 'Paid',   '2026-10-15', 'Next service due at 35,000 km or 12 months.'),
(2, 'INV-2026-502', 2, 2, 2, 2598.00, 'Front Ceramic Brake Pads Set (Rs. 1,650), DOT-4 Brake Fluid 500ml (Rs. 320)',              1970.00, 350.00, 150.00, 429.12, 5197.12, 'Paid',   '2026-10-20', 'Advised gentle braking for first 200 km.'),
(3, 'INV-2026-503', 3, 3, 3, 2199.00, 'Activated Carbon Cabin AC Filter (Rs. 680), O-Ring Seal Kit (Rs. 180)',                     860.00, 300.00,   0.00, 302.31, 3661.31, 'Paid',   '2026-10-28', 'AC cooling tested at 6.2°C at center vent.'),
(4, 'INV-2026-504', 4, 4, 4, 3198.00, 'Microfiber Wiper Blades Pair (Rs. 750)',                                                    750.00, 200.00, 100.00, 364.32, 4412.32, 'Paid',   '2026-11-02', 'Battery health 98% SOH verified.'),
(5, 'INV-2026-505', 5, 5, 5, 6998.00, 'Fuel Filter Cartridge (Rs. 1,450), Injector Seal Kit (Rs. 850), Coolant 2L (Rs. 520)',    2820.00, 750.00, 500.00, 906.12, 10974.12,'Paid',   '2026-11-08', 'Engine idle smooth after injector calibration.'),
(6, 'INV-2026-506', 6, 6, 6, 4200.00, 'Terminal Clamp Set & Anti-Corrosion Spray (Rs. 280)',                                       280.00, 200.00,   0.00, 421.20, 5101.20, 'Unpaid', '2026-11-16', 'Proforma invoice generated; awaiting completion.');

-- 9. Insert Payments for Paid Invoices
INSERT INTO payments (id, transaction_code, invoice_id, booking_id, customer_id, amount_paid, payment_method, payment_status, payment_date, reference_note) VALUES
(1, 'TXN-UPI-908112',  1, 1, 1, 5556.82,  'UPI',  'Success', '2026-10-15 17:15:00', 'Paid via Google Pay (UPI Ref: 628819201145)'),
(2, 'TXN-CARD-908245', 2, 2, 2, 5197.12,  'Card', 'Success', '2026-10-20 16:40:00', 'HDFC Visa Credit Card ending 4421'),
(3, 'TXN-CASH-908389', 3, 3, 3, 3661.31,  'Cash', 'Success', '2026-10-28 18:05:00', 'Cash received at service desk counter'),
(4, 'TXN-UPI-908510',  4, 4, 4, 4412.32,  'UPI',  'Success', '2026-11-02 17:50:00', 'Paid via PhonePe (UPI Ref: 630644198230)'),
(5, 'TXN-CARD-908677', 5, 5, 5, 10974.12, 'Card', 'Success', '2026-11-08 19:10:00', 'ICICI Mastercard Debit Card ending 8810');

-- 10. Insert Service History for Completed Bookings
INSERT INTO service_history (id, booking_id, customer_id, vehicle_id, mechanic_id, service_date, completed_date, service_types_summary, work_done_notes, odometer_reading, amount_paid, service_status) VALUES
(1, 1, 1, 1, 1, '2026-10-15', '2026-10-15', 'General Service, Oil Change',           'Completed 40-point inspection, flushed engine oil with 5W-30 synthetic, replaced air & oil filters.', 24500, 5556.82,  'Completed'),
(2, 2, 2, 2, 3, '2026-10-20', '2026-10-20', 'Brake Repair, Washing and Cleaning',    'Replaced front brake pads, bled DOT-4 brake fluid, and performed full foam exterior wash.',           31200, 5197.12,  'Completed'),
(3, 3, 3, 3, 2, '2026-10-28', '2026-10-28', 'AC Repair',                             'Vacuum leak test passed, recharged 450g R134a refrigerant, replaced activated carbon cabin filter.',   42800, 3661.31,  'Completed'),
(4, 4, 4, 4, 5, '2026-11-02', '2026-11-02', 'General Service, Washing and Cleaning', 'EV high-voltage harness inspection, suspension torque check, new wiper blades, and full detailing.',  14200, 4412.32,  'Completed'),
(5, 5, 5, 5, 1, '2026-11-08', '2026-11-08', 'Engine Repair, Oil Change',             'Ultrasonic injector cleaning, fuel filter replacement, synthetic diesel oil change & ECU diagnostics.',29600, 10974.12, 'Completed');
