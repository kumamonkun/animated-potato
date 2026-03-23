import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import StaffDashboard from './pages/StaffDashboard'
import WeeklyReportForm from './pages/WeeklyReportForm'
import HODApprovalQueue from './pages/HODApprovalQueue'
import MyReports from './pages/MyReports'
import ReportDetail from './pages/ReportDetail'
import HRDashboard from './pages/HRDashboard'
import MonthlyReports from './pages/MonthlyReports'
import UserManagement from './pages/UserManagement'
import KPIDashboard from './pages/KPIDashboard'
import Profile from './pages/Profile'
import ForgotPassword from './pages/ForgotPassword'
import DeadlineSettings from './pages/DeadlineSettings'
import EmailSettings from './pages/EmailSettings'
import TemplateManagement from './pages/TemplateManagement'
import AuditTrail from './pages/AuditTrail'
import ErrorBoundary from './components/ErrorBoundary'

function PrivateRoute({ children }) {
  return localStorage.getItem('token') ? children : <Navigate to="/login" />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<PrivateRoute><ErrorBoundary><StaffDashboard /></ErrorBoundary></PrivateRoute>} />
        <Route path="/reports" element={<PrivateRoute><ErrorBoundary><MyReports /></ErrorBoundary></PrivateRoute>} />
        <Route path="/reports/:id" element={<PrivateRoute><ErrorBoundary><ReportDetail /></ErrorBoundary></PrivateRoute>} />
        <Route path="/report/new" element={<PrivateRoute><ErrorBoundary><WeeklyReportForm /></ErrorBoundary></PrivateRoute>} />
        <Route path="/report/edit/:id" element={<PrivateRoute><ErrorBoundary><WeeklyReportForm /></ErrorBoundary></PrivateRoute>} />
        <Route path="/approvals" element={<PrivateRoute><ErrorBoundary><HODApprovalQueue /></ErrorBoundary></PrivateRoute>} />
        <Route path="/hr" element={<PrivateRoute><ErrorBoundary><HRDashboard /></ErrorBoundary></PrivateRoute>} />
        <Route path="/monthly" element={<PrivateRoute><ErrorBoundary><MonthlyReports /></ErrorBoundary></PrivateRoute>} />
        <Route path="/users" element={<PrivateRoute><ErrorBoundary><UserManagement /></ErrorBoundary></PrivateRoute>} />
        <Route path="/kpi" element={<PrivateRoute><ErrorBoundary><KPIDashboard /></ErrorBoundary></PrivateRoute>} />
        <Route path="/profile" element={<PrivateRoute><ErrorBoundary><Profile /></ErrorBoundary></PrivateRoute>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/deadlines" element={<PrivateRoute><ErrorBoundary><DeadlineSettings /></ErrorBoundary></PrivateRoute>} />
        <Route path="/email-settings" element={<PrivateRoute><ErrorBoundary><EmailSettings /></ErrorBoundary></PrivateRoute>} />
        <Route path="/templates" element={<PrivateRoute><ErrorBoundary><TemplateManagement /></ErrorBoundary></PrivateRoute>} />
        <Route path="/audit" element={<PrivateRoute><ErrorBoundary><AuditTrail /></ErrorBoundary></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  )
}
