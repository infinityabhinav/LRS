import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import LandCard from '../components/LandCard';

const LandListing = () => {
  const [lands, setLands] = useState([]);
  const [allLands, setAllLands] = useState([]); // Store all lands for reference
  const [filters, setFilters] = useState({
    city: '',
    minPrice: '',
    maxPrice: '',
    minArea: '',
    maxArea: ''
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFiltering, setIsFiltering] = useState(false);
  const navigate = useNavigate();

  // Fetch lands on component mount
  useEffect(() => {
    fetchLands();
  }, []);

  // Fetch lands from API
  const fetchLands = async (applyFilters = false) => {
    setLoading(true);
    setError('');
    
    try {
      // Build query params
      const params = new URLSearchParams();
      
      // Only add filters if applyFilters is true
      if (applyFilters) {
        if (filters.city && filters.city.trim() !== '') {
          params.append('city', filters.city.trim());
        }
        if (filters.minPrice && filters.minPrice !== '') {
          params.append('minPrice', filters.minPrice);
        }
        if (filters.maxPrice && filters.maxPrice !== '') {
          params.append('maxPrice', filters.maxPrice);
        }
        if (filters.minArea && filters.minArea !== '') {
          params.append('minArea', filters.minArea);
        }
        if (filters.maxArea && filters.maxArea !== '') {
          params.append('maxArea', filters.maxArea);
        }
      }

      const queryString = params.toString();
      console.log('🔍 Fetching lands with params:', queryString || 'none (all lands)');
      
      const res = await axios.get(`/api/land/available${queryString ? `?${queryString}` : ''}`);
      
      console.log('✅ Received lands:', res.data.lands.length);
      
      setLands(res.data.lands);
      
      // Store all lands if no filters applied
      if (!applyFilters) {
        setAllLands(res.data.lands);
      }
      
      setIsFiltering(applyFilters);
      
    } catch (error) {
      console.error('❌ Error fetching lands:', error);
      
      if (error.response) {
        // Server responded with error
        setError(error.response.data.message || 'Failed to fetch lands');
      } else if (error.request) {
        // No response from server
        setError('Cannot connect to server. Please check if backend is running.');
      } else {
        // Other errors
        setError('An error occurred while fetching lands');
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle filter input changes
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters({ ...filters, [name]: value });
  };

  // Handle search button click
  const handleSearch = (e) => {
    e.preventDefault();
    console.log('🔎 Searching with filters:', filters);
    fetchLands(true);
  };

  // Clear all filters
  const handleClearFilters = () => {
    console.log('🧹 Clearing filters');
    setFilters({
      city: '',
      minPrice: '',
      maxPrice: '',
      minArea: '',
      maxArea: ''
    });
    setIsFiltering(false);
    fetchLands(false); // Fetch all lands
  };

  // Navigate to buy land page
  const handleBuyClick = (landId) => {
    navigate(`/buy-land/${landId}`);
  };

  // Loading state
  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <h3>Loading available lands...</h3>
          <p>Please wait</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="container">
        <div className="error-message" style={{ padding: '30px', textAlign: 'center' }}>
          <h3>⚠️ Error</h3>
          <p>{error}</p>
          <button 
            className="btn btn-primary"
            onClick={() => fetchLands(false)}
            style={{ marginTop: '15px' }}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="dashboard-header">
        <div>
          <h1>🏡 Available Lands for Sale</h1>
          <p style={{ color: '#666', marginTop: '5px' }}>
            Browse and purchase verified land properties
          </p>
        </div>
      </div>

      {/* Filter Section */}
      <div className="filter-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3>🔍 Filter Lands</h3>
          {isFiltering && (
            <span style={{ 
              padding: '5px 10px', 
              background: '#e3f2fd', 
              borderRadius: '5px',
              fontSize: '14px',
              color: '#1976d2'
            }}>
              Filters Active
            </span>
          )}
        </div>
        
        <form onSubmit={handleSearch}>
          <div className="filter-grid">
            <div className="form-group">
              <label>City</label>
              <input
                type="text"
                name="city"
                value={filters.city}
                onChange={handleFilterChange}
                placeholder="e.g., Mumbai, Bihar"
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
                placeholder="e.g., 1000"
                min="0"
              />
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
            <button 
              type="submit"
              className="btn btn-primary"
            >
              🔎 Search
            </button>
            <button 
              type="button"
              className="btn btn-secondary"
              onClick={handleClearFilters}
            >
              🧹 Clear Filters
            </button>
          </div>
        </form>
      </div>

      {/* Results Summary */}
      <div style={{ 
        marginTop: '20px', 
        marginBottom: '15px',
        padding: '15px',
        background: '#f8f9fa',
        borderRadius: '8px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <strong style={{ fontSize: '18px', color: '#2c3e50' }}>
            {lands.length} {lands.length === 1 ? 'Land' : 'Lands'} Found
          </strong>
          {isFiltering && (
            <span style={{ marginLeft: '10px', color: '#666', fontSize: '14px' }}>
              (filtered from {allLands.length} total)
            </span>
          )}
        </div>
        
        {lands.length > 0 && (
          <div style={{ fontSize: '14px', color: '#666' }}>
            Sort by: <select style={{ padding: '5px', borderRadius: '3px' }}>
              <option>Newest First</option>
              <option>Price: Low to High</option>
              <option>Price: High to Low</option>
              <option>Area: Small to Large</option>
            </select>
          </div>
        )}
      </div>

      {/* Lands Grid or Empty State */}
      {lands.length === 0 ? (
        <div className="empty-state" style={{ padding: '50px', textAlign: 'center' }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>🏚️</div>
          <h3>No Lands Available</h3>
          {isFiltering ? (
            <>
              <p style={{ marginTop: '10px', color: '#666' }}>
                No lands match your current filters.
              </p>
              <p style={{ color: '#666' }}>
                Try adjusting your search criteria.
              </p>
              <button 
                className="btn btn-primary"
                onClick={handleClearFilters}
                style={{ marginTop: '20px' }}
              >
                Show All Lands
              </button>
            </>
          ) : (
            <>
              <p style={{ marginTop: '10px', color: '#666' }}>
                There are currently no verified lands for sale.
              </p>
              <p style={{ color: '#666' }}>
                Check back later or contact the admin.
              </p>
              <div style={{ marginTop: '20px', padding: '15px', background: '#fff3cd', borderRadius: '5px' }}>
                <strong>Note:</strong> For lands to appear here, they must be:
                <ul style={{ marginTop: '10px', textAlign: 'left', display: 'inline-block' }}>
                  <li>✅ Verified by Admin</li>
                  <li>💰 Set for Sale by Owner</li>
                </ul>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="lands-grid">
          {lands.map(land => (
            <LandCard
              key={land._id}
              land={land}
              actions={
                <button 
                  className="btn btn-success"
                  onClick={() => handleBuyClick(land._id)}
                  style={{ width: '100%' }}
                >
                  💳 Buy This Land
                </button>
              }
            />
          ))}
        </div>
      )}

      {/* Debug Info (Remove in production) */}
      {process.env.NODE_ENV === 'development' && (
        <div style={{ 
          marginTop: '30px', 
          padding: '15px', 
          background: '#f0f0f0', 
          borderRadius: '5px',
          fontSize: '12px',
          fontFamily: 'monospace'
        }}>
          <strong>🐛 Debug Info:</strong>
          <pre style={{ marginTop: '10px', overflow: 'auto' }}>
            {JSON.stringify({
              totalLands: lands.length,
              isFiltering,
              activeFilters: Object.entries(filters)
                .filter(([_, value]) => value !== '')
                .reduce((obj, [key, value]) => ({ ...obj, [key]: value }), {})
            }, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

export default LandListing;