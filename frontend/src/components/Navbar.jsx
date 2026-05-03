import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        🏡 Land Registry System
      </div>
      <div className="navbar-menu">
        <Link to="/">Dashboard</Link>
        
        {user.role === 'seller' && (
          <>
            <Link to="/add-land">Add Land</Link>
            <Link to="/my-lands">My Lands</Link>
          </>
        )}
        
        {user.role === 'buyer' && (
          <>
            <Link to="/lands">Browse Lands</Link>
            <Link to="/my-requests">My Requests</Link>
          </>
        )}
        
        {user.role === 'admin' && (
          <>
            <Link to="/admin/requests">Requests</Link>
            <Link to="/blockchain">Blockchain</Link>
          </>
        )}
        
        <span style={{color: '#ecf0f1'}}>
          {user.name} ({user.role})
        </span>
        
        <button onClick={logout} className="btn btn-logout">
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;