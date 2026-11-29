# 🧾 Invoicing System

A full-stack invoicing and billing management application built to simplify business operations, including customer management, product management, GST-based invoice generation, payment tracking, and inventory management.

---

## ✨ Features

### 1. User Authentication & Authorization
- User login and authentication.
- Role-based access control.
- Supports Admin, Manager, Staff, and Accountant roles.
- Protected API routes.

### 2. Customer Management
- Add, view, update, and delete customer records.
- Store customer contact information.
- Maintain separate billing and shipping addresses.
- Manage customer GSTIN details.

### 3. Product & Item Management
- Add, update, view, and delete products.
- Manage SKU and barcode information.
- Configure product prices and HSN codes.
- Set GST rates.
- Track available stock and low-stock alerts.

### 4. Invoice Management
- Generate and manage invoices.
- Add multiple products to an invoice.
- Automatically calculate taxable amounts and GST.
- Support CGST, SGST, and IGST calculations.
- Track invoice payment status.
- Generate PDF invoices.
- Support recurring invoices.

### 5. Payment Management
- Record customer payments.
- Support multiple payment methods, including Cash, NEFT, RTGS, IMPS, UPI, Cheque, and Razorpay.
- Track payment status and transaction references.

### 6. Inventory Management
- Track stock-in and stock-out transactions.
- Record inventory adjustments.
- Maintain inventory transaction history.
- Monitor available product stock.

### 7. Dashboard
- Display invoice and business-related information.
- Monitor payment and inventory information.

### 8. Company Settings
- Configure company name and GSTIN.
- Manage company address and state.
- Store UPI payment information.

---

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- Axios
- CSS
  ![frontend](screenshot/image4.png)
  ![frontend](screenshot/image2.png)
  ![frontend](screenshot/image3.png)
  
### Backend
- Node.js
- Express.js
- JavaScript (ES Modules)
- REST API
- JWT-based authentication
- bcrypt for password hashing
- Node-Cron for scheduled recurring invoice processing
- Swagger UI for API documentation
  ![frontend](screenshot/image1.png)

### Database
- MySQL
- MySQL2
- SQL-based relational database
- Foreign key constraints

---

## 🗄️ Database Structure

The application uses a MySQL database named `invoicing_system`, consisting of eight main tables.

| Table | Description |
|---|---|
| `users` | Stores user accounts, roles, and authentication information. |
| `customers` | Stores customer details, GSTIN, and addresses. |
| `items` | Stores product information, prices, GST rates, and stock. |
| `settings` | Stores company details and payment settings. |
| `invoices` | Stores invoice information, totals, and payment status. |
| `invoice_items` | Stores individual products and quantities associated with invoices. |
| `payments` | Stores payment transactions and payment details. |
| `inventory_logs` | Maintains stock movement and adjustment history. |

### Database Relationships
- One customer can have multiple invoices.
- One invoice can contain multiple invoice items.
- One product can appear in multiple invoice items.
- One invoice can have multiple payment records.
- One product can have multiple inventory log records.
- Payments are associated with the users who collect them.

---

## 📁 Project Structure

The project is organized into separate frontend and backend directories.

```text
Invoicing-System/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── package.json
│   └── server.js
│
├── database/
│   ├── users.sql
│   ├── customers.sql
│   ├── items.sql
│   ├── settings.sql
│   ├── invoices.sql
│   ├── invoice_items.sql
│   ├── payments.sql
│   └── inventory_logs.sql
│
└── README.md
```
