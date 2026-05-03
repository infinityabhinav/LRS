import React, { useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import SellerDashboard from './pages/SellerDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import AddLand from './pages/AddLand';
import LandListing from './pages/LandListing';
import BuyLand from './pages/BuyLand';
import BlockchainView from './pages/BlockchainView';

import './App.css';

function App() {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <div className="loading">Loading application...</div>;
  }

  // Dashboard router based on role
  const DashboardRouter = () => {
    if (!user) return <Navigate to="/login" />;
    
    switch(user.role) {
      case 'admin':
        return <AdminDashboard />;
      case 'seller':
        return <SellerDashboard />;
      case 'buyer':
        return <BuyerDashboard />;
      default:
        return <Navigate to="/login" />;
    }
  };

  return (
    <BrowserRouter>
      <div className="App">
        <Navbar />
        <Routes>
          {/* Public Routes */}
          <Route 
            path="/login" 
            element={user ? <Navigate to="/" /> : <Login />} 
          />
          <Route 
            path="/register" 
            element={user ? <Navigate to="/" /> : <Register />} 
          />

          {/* Protected Routes */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <DashboardRouter />
              </ProtectedRoute>
            } 
          />

          {/* Seller Routes */}
          <Route 
            path="/add-land" 
            element={
              <ProtectedRoute allowedRoles={['seller']}>
                <AddLand />
              </ProtectedRoute>
            } 
          />

          {/* Buyer Routes */}
          <Route 
            path="/lands" 
            element={
              <ProtectedRoute allowedRoles={['buyer']}>
                <LandListing />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/buy-land/:landId" 
            element={
              <ProtectedRoute allowedRoles={['buyer']}>
                <BuyLand />
              </ProtectedRoute>
            } 
          />

          {/* Admin Routes */}
          <Route 
            path="/blockchain" 
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <BlockchainView />
              </ProtectedRoute>
            } 
          />

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;