// All the screens (routes) of the app in one place.

import { Navigate, Route, Routes } from 'react-router-dom';
import RequireLogin from './components/RequireLogin';
import ProtectedLayout from './components/ProtectedLayout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ChooseShop from './pages/ChooseShop';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerPage from './pages/CustomerPage';
import Statement from './pages/Statement';

export default function App() {
  return (
    <Routes>
      {/* Open to everyone (no login needed) */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      {/* The customer's link. Public, so it is NOT inside the login guard. */}
      <Route path="/statement/:token" element={<Statement />} />

      {/* You must be logged in (phone number) for everything below */}
      <Route element={<RequireLogin />}>
        <Route path="/choose-shop" element={<ChooseShop />} />

        {/* ...and you must have a shop open for these. They get the top bar + bottom nav. */}
        <Route element={<ProtectedLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerPage />} />
        </Route>
      </Route>

      {/* Any unknown address goes home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
