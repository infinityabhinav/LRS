import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import LandCard from '../components/LandCard';
import { AuthContext } from '../context/AuthContext';

const BuyerDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [lands, setLands] = useState([]);
  const [filteredLands, setFilteredLands] = useState([]);
  const [filters, setFilters] = useState({
    city: '',
    state: '',
    minPrice: '',
    maxPrice: '',
    minArea: '',
    maxArea: '',
    status: 'on-sale'
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('available-lands');
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [lands, filters]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [requestsRes, landsRes] = await Promise.all([
        axios.get('/api/request/my-requests'),
        axios.get('/api/land/available')
      ]);
      
      setRequests(requestsRes.data.requests);
      setLands(landsRes.data.lands);
      setFilteredLands(landsRes.data.lands);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...lands];

    if (filters.city && filters.city.trim() !== '') {
      filtered = filtered.filter(land => 
        land.location.city.toLowerCase().includes(filters.city.toLowerCase())
      );
    }

    if (filters.state && filters.state.trim() !== '') {
      filtered = filtered.filter(land => 
        land.location.state.toLowerCase().includes(filters.state.toLowerCase())
      );
    }

    if (filters.minPrice && filters.minPrice !== '') {
      filtered = filtered.filter(land => 
        land.price >= parseFloat(filters.minPrice)
      );
    }
    if (filters.maxPrice && filters.maxPrice !== '') {
      filtered = filtered.filter(land => 
        land.price <= parseFloat(filters.maxPrice)
      );
    }

    if (filters.minArea && filters.minArea !== '') {
      filtered = filtered.filter(land => 
        land.area.value >= parseFloat(filters.minArea)
      );
    }
    if (filters.maxArea && filters.maxArea !== '') {
      filtered = filtered.filter(land => 
        land.area.value <= parseFloat(filters.maxArea)
      );
    }

    setFilteredLands(filtered);
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleClearFilters = () => {
    setFilters({
      city: '',
      state: '',
      minPrice: '',
      maxPrice: '',
      minArea: '',
      maxArea: '',
      status: 'on-sale'
    });
  };

  const handleBuyClick = (landId) => {
    navigate(`/buy-land/${landId}`);
  };

  const hasActiveFilters = () => {
    return filters.city || filters.state || filters.minPrice || 
           filters.maxPrice || filters.minArea || filters.maxArea;
  };

  if (loading) {
    return (
      <div className="loading">
        <h3>Loading dashboard...</h3>
        <p>Please wait</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>🏠 Buyer Dashboard</h1>
          <p style={{ color: '#666', marginTop: '5px' }}>
            Browse and purchase verified land properties
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{
        display: 'flex',
        gap: '10px',
        marginBottom: '20px',
        borderBottom: '2px solid #eee',
        paddingBottom: '5px'
      }}>
        <button
          onClick={() => setActiveTab('available-lands')}
          style={{
            padding: '12px 24px',
            background: activeTab === 'available-lands' ? '#3498db' : 'transparent',
            color: activeTab === 'available-lands' ? 'white' : '#666',
            border: 'none',
            borderBottom: activeTab === 'available-lands' ? '3px solid #2980b9' : 'none',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: '500',
            borderRadius: '5px 5px 0 0'
          }}
        >
          🏡 Available Lands ({filteredLands.length})
        </button>
        <button
          onClick={() => setActiveTab('my-requests')}
          style={{
            padding: '12px 24px',
            background: activeTab === 'my-requests' ? '#3498db' : 'transparent',
            color: activeTab === 'my-requests' ? 'white' : '#666',
            border: 'none',
            borderBottom: activeTab === 'my-requests' ? '3px solid #2980b9' : 'none',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: '500',
            borderRadius: '5px 5px 0 0'
          }}
        >
          📝 My Requests ({requests.length})
        </button>
      </div>

      {/* Available Lands Tab */}
      {activeTab === 'available-lands' && (
        <>
          {/* Filter Section */}
          <div className="filter-section">
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '15px'
            }}>
              <h3>🔍 Search & Filter Lands</h3>
              {hasActiveFilters() && (
                <span style={{
                  padding: '5px 12px',
                  background: '#e3f2fd',
                  color: '#1976d2',
                  borderRadius: '5px',
                  fontSize: '13px',
                  fontWeight: '500'
                }}>
                  Filters Active
                </span>
              )}
            </div>

            <div className="filter-grid">
              <div className="form-group">
                <label>City</label>
                <input
                  type="text"
                  name="city"
                  value={filters.city}
                  onChange={handleFilterChange}
                  placeholder="e.g., Patna, Delhi"
                />
              </div>

              <div className="form-group">
                <label>State</label>
                <input
                  type="text"
                  name="state"
                  value={filters.state}
                  onChange={handleFilterChange}
                  placeholder="e.g., Bihar, Maharashtra"
                />
              </div>

              <div className="form-group">
                <label>Min Price (₹)</label>
                <input
                  type="number"
                  name="minPrice"
                  value={filters.minPrice}
                  onChange={handleFilterChange}
                  placeholder="e.g., 1000000"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label>Max Price (₹)</label>
                <input
                  type="number"
                  name="maxPrice"
                  value={filters.maxPrice}
                  onChange={handleFilterChange}
                  placeholder="e.g., 10000000"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label>Min Area (sq.ft)</label>
                <input
                  type="number"
                  name="minArea"
                  value={filters.minArea}
                  onChange={handleFilterChange}
                  placeholder="e.g., 100"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label>Max Area (sq.ft)</label>
                <input
                  type="number"
                  name="maxArea"
                  value={filters.maxArea}
                  onChange={handleFilterChange}
                  placeholder="e.g., 5000"
                  min="0"
                />
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
              <button 
                className="btn btn-secondary"
                onClick={handleClearFilters}
              >
                🧹 Clear Filters
              </button>
            </div>
          </div>

          {/* Results Summary */}
          <div style={{
            background: '#f8f9fa',
            padding: '15px',
            borderRadius: '8px',
            marginTop: '20px',
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <strong style={{ fontSize: '16px', color: '#2c3e50' }}>
                {filteredLands.length} {filteredLands.length === 1 ? 'Land' : 'Lands'} Available
              </strong>
              {hasActiveFilters() && (
                <span style={{ marginLeft: '10px', color: '#666', fontSize: '14px' }}>
                  (filtered from {lands.length} total)
                </span>
              )}
            </div>
            {filteredLands.length > 0 && (
              <button
                className="btn btn-primary"
                onClick={fetchData}
                style={{ fontSize: '13px', padding: '8px 15px' }}
              >
                🔄 Refresh
              </button>
            )}
          </div>

          {/* Lands Grid */}
          {filteredLands.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '60px', marginBottom: '20px' }}>🏚️</div>
              <h3>No Lands Available</h3>
              {hasActiveFilters() ? (
                <>
                  <p style={{ color: '#666', marginTop: '10px' }}>
                    No lands match your current filters.
                  </p>
                  <button 
                    className="btn btn-primary"
                    onClick={handleClearFilters}
                    style={{ marginTop: '15px' }}
                  >
                    Clear Filters & Show All
                  </button>
                </>
              ) : (
                <>
                  <p style={{ color: '#666', marginTop: '10px' }}>
                    There are currently no verified lands for sale.
                  </p>
                  <button 
                    className="btn btn-primary"
                    onClick={fetchData}
                    style={{ marginTop: '15px' }}
                  >
                    🔄 Refresh Listings
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="lands-grid">
              {filteredLands.map(land => (
                <LandCard
                  key={land._id}
                  land={land}
                  actions={
                    <button 
                      className="btn btn-success"
                      onClick={() => handleBuyClick(land._id)}
                      style={{ width: '100%' }}
                    >
                      💰 Buy This Land
                    </button>
                  }
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* My Requests Tab */}
      {activeTab === 'my-requests' && (
        <div className="card">
          <div className="card-header">
            <h3>📝 My Purchase Requests</h3>
          </div>
          <div className="card-body">
            {requests.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: '60px', marginBottom: '20px' }}>📋</div>
                <h3>No Purchase Requests Yet</h3>
                <p style={{ color: '#666', marginTop: '10px' }}>
                  You haven't made any purchase requests yet.
                </p>
                <button
                  className="btn btn-primary"
                  onClick={() => setActiveTab('available-lands')}
                  style={{ marginTop: '15px' }}
                >
                  Browse Available Lands
                </button>
              </div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Land ID</th>
                      <th>Location</th>
                      <th>Price</th>
                      <th>Co-Buyers</th>
                      <th>Status</th>
                      <th>Requested Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map(request => {
                      return (
                        <tr key={request._id}>
                          <td>
                            <strong>{request.landId?.landId || 'N/A'}</strong>
                          </td>
                          <td>
                            {request.landId?.location?.city}, {request.landId?.location?.state}
                            <br />
                            <small style={{ color: '#666' }}>
                              {request.landId?.location?.address}
                            </small>
                          </td>
                          <td>
                            <strong>₹{request.landId?.price?.toLocaleString()}</strong>
                          </td>
                          <td>
                            {/* Show all co-buyers */}
                            {request.buyers && request.buyers.length > 0 ? (
                              <div style={{ minWidth: '200px' }}>
                                {request.buyers.map((buyer, index) => (
                                  <div 
                                    key={index}
                                    style={{
                                      background: buyer.userId?._id === user?.id ? '#e3f2fd' : '#f5f5f5',
                                      padding: '5px 10px',
                                      borderRadius: '5px',
                                      marginBottom: '5px',
                                      fontSize: '13px',
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center'
                                    }}
                                  >
                                    <span>
                                      {buyer.name || buyer.userId?.name}
                                      {buyer.userId?._id === user?.id && (
                                        <span style={{ 
                                          marginLeft: '5px', 
                                          color: '#1976d2',
                                          fontWeight: '600'
                                        }}>
                                          (You)
                                        </span>
                                      )}
                                    </span>
                                    <span style={{
                                      padding: '2px 6px',
                                      background: '#3498db',
                                      color: 'white',
                                      borderRadius: '3px',
                                      fontSize: '11px',
                                      fontWeight: '600'
                                    }}>
                                      {buyer.percentage}%
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span style={{ color: '#999' }}>N/A</span>
                            )}
                          </td>
                          <td>
                            <span className={`land-status ${request.status}`}>
                              {request.status === 'pending' && '⏳ '}
                              {request.status === 'approved' && '✅ '}
                              {request.status === 'rejected' && '❌ '}
                              {request.status.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            {new Date(request.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BuyerDashboard;