import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import LandCard from '../components/LandCard';

const SellerDashboard = () => {
  const [lands, setLands] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [landsRes, requestsRes] = await Promise.all([
        axios.get('/api/land/my-lands'),
        axios.get('/api/request/seller-requests')
      ]);
      
      setLands(landsRes.data.lands);
      setRequests(requestsRes.data.requests);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetForSale = async (landId) => {
    try {
      await axios.put(`/api/land/${landId}/set-for-sale`);
      alert('Land set for sale successfully!');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Error setting land for sale');
    }
  };

  const handleAddNominees = async (landId) => {
    navigate(`/add-nominees/${landId}`);
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Seller Dashboard</h1>
        <button 
          className="btn btn-primary"
          onClick={() => navigate('/add-land')}
        >
          + Register New Land
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>My Lands ({lands.length})</h3>
        </div>
        <div className="card-body">
          {lands.length === 0 ? (
            <div className="empty-state">
              <h3>No lands registered yet</h3>
              <p>Click "Register New Land" to get started</p>
            </div>
          ) : (
            <div className="lands-grid">
              {lands.map(land => (
                <LandCard
                  key={land._id}
                  land={land}
                  actions={
                    <>
                      {land.isVerified && land.status === 'verified' && (
                        <button 
                          className="btn btn-success"
                          onClick={() => handleSetForSale(land._id)}
                        >
                          Set for Sale
                        </button>
                      )}
                      {land.isVerified && (
                        <button 
                          className="btn btn-secondary"
                          onClick={() => handleAddNominees(land._id)}
                        >
                          Add Nominees
                        </button>
                      )}
                    </>
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card mt-3">
        <div className="card-header">
          <h3>Purchase Requests</h3>
        </div>
        <div className="card-body">
          {requests.length === 0 ? (
            <div className="empty-state">
              <p>No purchase requests yet</p>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Land ID</th>
                    <th>Buyer(s)</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
             

<tbody>
  {requests.map(request => (
    <tr key={request._id}>
      <td>{request.landId?.landId}</td>
      <td>
        {/* Show all buyers */}
        {request.buyers && request.buyers.length > 0 ? (
          <div>
            {request.buyers.map((buyer, index) => (
              <div 
                key={index}
                style={{
                  background: '#f0f0f0',
                  padding: '4px 8px',
                  borderRadius: '3px',
                  marginBottom: '4px',
                  fontSize: '13px'
                }}
              >
                {buyer.name} 
                <span style={{
                  marginLeft: '5px',
                  padding: '2px 5px',
                  background: '#3498db',
                  color: 'white',
                  borderRadius: '3px',
                  fontSize: '11px'
                }}>
                  {buyer.percentage}%
                </span>
              </div>
            ))}
          </div>
        ) : (
          <span>{request.requestedBy?.name}</span>
        )}
      </td>
      <td>
        <span className={`land-status ${request.status}`}>
          {request.status}
        </span>
      </td>
      <td>{new Date(request.createdAt).toLocaleDateString()}</td>
    </tr>
  ))}
</tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SellerDashboard;