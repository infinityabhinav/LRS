import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);
  const [pendingLands, setPendingLands] = useState([]);
  const [activeTab, setActiveTab] = useState('requests'); // 'requests' or 'lands'
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, requestsRes, landsRes] = await Promise.all([
        axios.get('/api/admin/stats'),
        axios.get('/api/admin/requests?status=pending'),
        axios.get('/api/admin/pending-lands')
      ]);
      
      setStats(statsRes.data.stats);
      setRequests(requestsRes.data.requests);
      setPendingLands(landsRes.data.lands || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      alert('Error loading dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveRequest = async (requestId, type) => {
    if (!window.confirm('Are you sure you want to approve this request?')) {
      return;
    }

    try {
      const endpoint = type === 'land-registration' 
        ? `/api/admin/approve-land/${requestId}`
        : `/api/admin/approve-purchase/${requestId}`;
      
      const res = await axios.put(endpoint);
      alert(res.data.message || 'Request approved successfully!');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving request');
    }
  };

  const handleRejectRequest = async (requestId) => {
    const comments = prompt('Enter rejection reason:');
    if (!comments || comments.trim() === '') {
      alert('Rejection reason is required');
      return;
    }
    
    try {
      const res = await axios.put(`/api/admin/reject-request/${requestId}`, { comments });
      alert(res.data.message || 'Request rejected successfully!');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Error rejecting request');
    }
  };

  const handleApproveLandDirectly = async (landId) => {
    if (!window.confirm('Are you sure you want to verify this land?')) {
      return;
    }

    try {
      const res = await axios.put(`/api/admin/verify-land/${landId}`);
      alert(res.data.message || 'Land verified successfully!');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Error verifying land');
    }
  };

  const handleRejectLandDirectly = async (landId) => {
    const comments = prompt('Enter rejection reason:');
    if (!comments || comments.trim() === '') {
      alert('Rejection reason is required');
      return;
    }

    try {
      const res = await axios.put(`/api/admin/reject-land/${landId}`, { comments });
      alert(res.data.message || 'Land rejected successfully!');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Error rejecting land');
    }
  };

  const handleViewLandDetails = (land) => {
    const details = `
Land Details:
━━━━━━━━━━━━━━━━━━━━
Land ID: ${land.landId}
Location: ${land.location.address}, ${land.location.city}, ${land.location.state}
Pincode: ${land.location.pincode}
Area: ${land.area.value} ${land.area.unit}
Price: ₹${land.price.toLocaleString()}
Owner: ${land.owners[0]?.name}
Registered: ${new Date(land.createdAt).toLocaleDateString()}
Status: ${land.status}
Verified: ${land.isVerified ? 'Yes' : 'No'}
    `;
    alert(details);
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>🔐 Admin Dashboard</h1>
          <p>Manage land registry system</p>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="dashboard-stats">
          <div className="stat-card">
            <h3>Total Users</h3>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="stat-card">
            <h3>Total Lands</h3>
            <div className="stat-value">{stats.totalLands}</div>
          </div>
          <div className="stat-card">
            <h3>Verified Lands</h3>
            <div className="stat-value" style={{ color: '#27ae60' }}>
              {stats.verifiedLands}
            </div>
          </div>
          <div className="stat-card">
            <h3>Pending Requests</h3>
            <div className="stat-value" style={{ color: '#e74c3c' }}>
              {stats.pendingRequests}
            </div>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div style={{ 
        display: 'flex', 
        gap: '10px', 
        marginBottom: '20px',
        borderBottom: '2px solid #eee'
      }}>
        <button
          onClick={() => setActiveTab('requests')}
          style={{
            padding: '10px 20px',
            background: activeTab === 'requests' ? '#3498db' : 'transparent',
            color: activeTab === 'requests' ? 'white' : '#666',
            border: 'none',
            borderBottom: activeTab === 'requests' ? '3px solid #2980b9' : 'none',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: '500'
          }}
        >
          📋 Pending Requests ({requests.length})
        </button>
        <button
          onClick={() => setActiveTab('lands')}
          style={{
            padding: '10px 20px',
            background: activeTab === 'lands' ? '#3498db' : 'transparent',
            color: activeTab === 'lands' ? 'white' : '#666',
            border: 'none',
            borderBottom: activeTab === 'lands' ? '3px solid #2980b9' : 'none',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: '500'
          }}
        >
          🏡 Pending Lands ({pendingLands.length})
        </button>
      </div>

      {/* Pending Requests Tab */}
      {activeTab === 'requests' && (
        <div className="card">
          <div className="card-header">
            <h3>⏳ Pending Requests</h3>
          </div>
          <div className="card-body">
            {requests.length === 0 ? (
              <div className="empty-state">
                <p>✅ No pending requests</p>
              </div>
            ) : (
              <div className="table-container">
               // In the pending requests table section, update the buyers display:

<table>
  <thead>
    <tr>
      <th>Type</th>
      <th>Land ID</th>
      <th>Requested By</th>
      <th>Buyers/Details</th>
      <th>Date</th>
      <th>Actions</th>
    </tr>
  </thead>
  <tbody>
    {requests.map(request => (
      <tr key={request._id}>
        <td>
          <span style={{ 
            padding: '5px 10px', 
            background: '#e3f2fd', 
            borderRadius: '3px',
            fontSize: '12px'
          }}>
            {request.requestType.replace('-', ' ')}
          </span>
        </td>
        <td>{request.landId?.landId || 'N/A'}</td>
        <td>
          {request.requestedBy?.name}
          <br />
          <small style={{ color: '#666' }}>{request.requestedBy?.email}</small>
        </td>
        <td>
          {/* Show all buyers for purchase requests */}
          {request.requestType === 'land-purchase' && request.buyers && request.buyers.length > 0 ? (
            <div style={{ minWidth: '150px' }}>
              {request.buyers.map((buyer, index) => (
                <div 
                  key={index}
                  style={{
                    background: '#f5f5f5',
                    padding: '4px 8px',
                    borderRadius: '3px',
                    marginBottom: '3px',
                    fontSize: '12px'
                  }}
                >
                  {buyer.name} ({buyer.percentage}%)
                </div>
              ))}
            </div>
          ) : (
            <span style={{ fontSize: '12px', color: '#999' }}>-</span>
          )}
        </td>
        <td>{new Date(request.createdAt).toLocaleDateString()}</td>
        <td>
          <button 
            className="btn btn-success" 
            style={{ marginRight: '5px', fontSize: '12px' }}
            onClick={() => handleApproveRequest(request._id, request.requestType)}
          >
            ✅ Approve
          </button>
          <button 
            className="btn btn-danger"
            style={{ fontSize: '12px' }}
            onClick={() => handleRejectRequest(request._id)}
          >
            ❌ Reject
          </button>
        </td>
      </tr>
    ))}
  </tbody>
</table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pending Lands Tab */}
      {activeTab === 'lands' && (
        <div className="card">
          <div className="card-header">
            <h3>🏡 Lands Awaiting Verification</h3>
          </div>
          <div className="card-body">
            {pendingLands.length === 0 ? (
              <div className="empty-state">
                <p>✅ No lands pending verification</p>
              </div>
            ) : (
              <div className="lands-grid">
                {pendingLands.map(land => (
                  <div key={land._id} className="land-card" style={{ border: '2px solid #f39c12' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                      <h3 style={{ margin: 0 }}>Land ID: {land.landId}</h3>
                      <span className="land-status pending">
                        ⏳ Pending
                      </span>
                    </div>
                    
                    <div style={{ marginTop: '15px', fontSize: '14px' }}>
                      <p><strong>📍 Location:</strong> {land.location.address}</p>
                      <p><strong>🏙️ City:</strong> {land.location.city}, {land.location.state}</p>
                      <p><strong>📏 Area:</strong> {land.area.value} {land.area.unit}</p>
                      <p><strong>💰 Price:</strong> ₹{land.price.toLocaleString()}</p>
                      <p><strong>👤 Owner:</strong> {land.owners[0]?.name}</p>
                      <p><strong>📅 Registered:</strong> {new Date(land.createdAt).toLocaleDateString()}</p>
                    </div>

                    <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #eee' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ width: '100%', marginBottom: '10px', fontSize: '13px' }}
                        onClick={() => handleViewLandDetails(land)}
                      >
                        👁️ View Full Details
                      </button>
                      
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          className="btn btn-success"
                          style={{ flex: 1, fontSize: '13px' }}
                          onClick={() => handleApproveLandDirectly(land._id)}
                        >
                          ✅ Verify
                        </button>
                        <button
                          className="btn btn-danger"
                          style={{ flex: 1, fontSize: '13px' }}
                          onClick={() => handleRejectLandDirectly(land._id)}
                        >
                          ❌ Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div style={{ marginTop: '30px', display: 'flex', gap: '10px' }}>
        <button 
          className="btn btn-primary"
          onClick={() => navigate('/blockchain')}
        >
          🔗 View Blockchain
        </button>
        <button 
          className="btn btn-secondary"
          onClick={fetchData}
        >
          🔄 Refresh Data
        </button>
      </div>
    </div>
  );
};

export default AdminDashboard;