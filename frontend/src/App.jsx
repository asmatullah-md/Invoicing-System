import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers"; // ✅ Import the newly created page file
import ProtectedRoute from "./components/ProtectedRoute";
import Items from "./pages/Items";
import Invoices from "./pages/Invoices";
import InvoiceManagement from "./pages/InvoiceManagement";
import Payments from "./pages/Payments";
import Inventory from "./pages/Inventory";import Reports from "./pages/Reports";
export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Protected Environment Framework */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            
            {/* ✅ Mount the customer view terminal hook */}
            <Route path="/customers" element={<Customers />} />
            <Route path="/items" element={<Items/>}></Route>
            <Route path="/invoices" element={<Invoices/>}/>
            <Route path="/invoice-management" element={<InvoiceManagement />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/reports" element={<Reports/>}/>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}