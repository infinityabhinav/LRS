import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const BuyLand = () => {
  const { landId } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [land, setLand] = useState(null);
  const [numberOfBuyers, setNumberOfBuyers] = useState(1);
  const [buyerNames, setBuyerNames] = useState(['']);
  const [equalSplit, setEqualSplit] = useState(true);
  const [customPercentages, setCustomPercentages] = useState([100]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [requestStatus, setRequestStatus] = useState(null); // null, 'submitted', 'approved', 'rejected'

  useEffect(() => {
    fetchLand();
    checkExistingRequest();
  }, [landId]);

  useEffect(() => {
    calculatePercentages();
  }, [numberOfBuyers, equalSplit]);

  const fetchLand = async () => {
    try {
      const res = await axios.get(`/api/land/${landId}`);
      setLand(res.data.land);
    } catch (error) {
      setError('Error fetching land details');
    } finally {
      setLoading(false);
    }
  };

  const checkExistingRequest = async () => {
    try {
      const res = await axios.get('/api/request/my-requests');
      const existingRequest = res.data.requests.find(
        req => req.landId?._id === landId && req.requestType === 'land-purchase'
      );
      
      if (existingRequest) {
        setRequestStatus(existingRequest.status);
      }
    } catch (error) {
      console.error('Error checking existing request:', error);
    }
  };

  const calculatePercentages = () => {
    if (equalSplit) {
      const percentage = 100 / numberOfBuyers;
      const percentages = Array(numberOfBuyers).fill(percentage);
      setCustomPercentages(percentages);
    } else {
      // Keep custom percentages or reset
      if (customPercentages.length !== numberOfBuyers) {
        const percentage = 100 / numberOfBuyers;
        setCustomPercentages(Array(numberOfBuyers).fill(percentage));
      }
    }
  };

  const handleNumberOfBuyersChange = (e) => {
    const count = parseInt(e.target.value);
    if (count >= 1 && count <= 10) {
      setNumberOfBuyers(count);
      
      // Adjust buyer names array
      const newNames = Array(count).fill('');
      newNames[0] = user.name; // First buyer is always the logged-in user
      setBuyerNames(newNames);
      
      // Recalculate percentages
      if (equalSplit) {
        const percentage = 100 / count;
        setCustomPercentages(Array(count).fill(percentage));
      }
    }
  };

  const handleBuyerNameChange = (index, value) => {
    const newNames = [...buyerNames];
    newNames[index] = value;
    setBuyerNames(newNames);
  };

  const handlePercentageChange = (index, value) => {
    const newPercentages = [...customPercentages];
    newPercentages[index] = parseFloat(value) || 0;
    setCustomPercentages(newPercentages);
  };

  const getTotalPercentage = () => {
    return customPercentages.reduce((sum, p) => sum + parseFloat(p || 0), 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validate buyer names (except first one which is auto-filled)
    for (let i = 1; i < buyerNames.length; i++) {
      if (!buyerNames[i] || buyerNames[i].trim() === '') {
        setError(`Please enter name for Co-Buyer ${i}`);
        return;
      }
    }

    // Validate total percentage
    const totalPercentage = getTotalPercentage();
    if (Math.abs(totalPercentage - 100) > 0.01) {
      setError(`Total ownership must equal 100%. Current: ${totalPercentage.toFixed(2)}%`);
      return;
    }

    // Prepare buyers data
    const buyers = buyerNames.map((name, index) => ({
      userId: user.id, // In production, this should be actual user IDs
      name: name || user.name,
      percentage: parseFloat(customPercentages[index])
    }));

    console.log('Submitting purchase request:', { landId: land._id, buyers });

    setSubmitting(true);

    try {
      const response = await axios.post('/api/request/buy', {
        landId: land._id,
        buyers: buyers
      });
      
      setSuccess('Purchase request submitted successfully!');
      setRequestStatus('submitted');
      setSubmitting(false);
      
      // Show success message for 2 seconds then redirect
      setTimeout(() => {
        navigate('/');
      }, 2000);
      
    } catch (error) {
      console.error('Submission error:', error);
      setError(error.response?.data?.message || 'Error submitting purchase request');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <h3>Loading land details...</h3>
      </div>
    );
  }

  if (!land) {
    return (
      <div className="container">
        <div className="error-message">Land not found</div>
      </div>
    );
  }

  const totalPercentage = getTotalPercentage();
  const isValidTotal = Math.abs(totalPercentage - 100) < 0.01;

  return (
    <div className="container">
      <div className="form-container" style={{ maxWidth: '900px' }}>
        
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1>💰 Purchase Land</h1>
          <p style={{ color: '#666', marginTop: '10px' }}>
            Complete the form below to submit your purchase request
          </p>
        </div>

        {/* Land Details Card */}
        <div className="card mb-3" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', border: 'none' }}>
          <div className="card-header" style={{ background: 'transparent', borderBottom: '1px solid rgba(255,255,255,0.3)' }}>
            <h3 style={{ color: 'white', margin: 0 }}>🏡 Property Details</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <p style={{ marginBottom: '10px' }}>
                  <strong>Land ID:</strong><br />
                  <span style={{ fontSize: '18px' }}>{land.landId}</span>
                </p>
                <p style={{ marginBottom: '10px' }}>
                  <strong>📍 Location:</strong><br />
                  {land.location.address}, {land.location.city}
                </p>
              </div>
              <div>
                <p style={{ marginBottom: '10px' }}>
                  <strong>📏 Area:</strong><br />
                  {land.area.value} {land.area.unit}
                </p>
                <p style={{ marginBottom: '10px' }}>
                  <strong>💰 Total Price:</strong><br />
                  <span style={{ fontSize: '24px', fontWeight: 'bold' }}>₹{land.price.toLocaleString()}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Status Messages */}
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        {/* Request Status */}
        {requestStatus && (
          <div className={`card mb-3`} style={{
            background: requestStatus === 'approved' ? '#d4edda' : requestStatus === 'rejected' ? '#f8d7da' : '#fff3cd',
            border: `2px solid ${requestStatus === 'approved' ? '#28a745' : requestStatus === 'rejected' ? '#dc3545' : '#ffc107'}`
          }}>
            <div className="card-body" style={{ textAlign: 'center', padding: '20px' }}>
              <h3 style={{ marginBottom: '10px', color: requestStatus === 'approved' ? '#155724' : requestStatus === 'rejected' ? '#721c24' : '#856404' }}>
                {requestStatus === 'submitted' && '⏳ Request Submitted - Awaiting Approval'}
                {requestStatus === 'pending' && '⏳ Request Pending - Awaiting Approval'}
                {requestStatus === 'approved' && '✅ Request Approved - Purchase Complete!'}
                {requestStatus === 'rejected' && '❌ Request Rejected'}
              </h3>
              <p style={{ margin: 0, color: '#666' }}>
                {requestStatus === 'submitted' && 'Your purchase request has been submitted to the admin for verification.'}
                {requestStatus === 'pending' && 'Your purchase request is under review by the admin.'}
                {requestStatus === 'approved' && 'Congratulations! Your land purchase has been approved. You are now the owner.'}
                {requestStatus === 'rejected' && 'Your purchase request was rejected. Please contact support for details.'}
              </p>
              {(requestStatus === 'approved' || requestStatus === 'rejected') && (
                <button 
                  className="btn btn-primary"
                  onClick={() => navigate('/')}
                  style={{ marginTop: '15px' }}
                >
                  Go to Dashboard
                </button>
              )}
            </div>
          </div>
        )}

        {/* Purchase Form - Only show if no active request */}
        {!requestStatus && (
          <form onSubmit={handleSubmit}>
            
            {/* Buyer Configuration */}
            <div className="card mb-3">
              <div className="card-header">
                <h3>👥 Buyer Configuration</h3>
              </div>
              <div className="card-body">
                
                {/* Number of Buyers */}
                <div className="form-group">
                  <label style={{ fontSize: '16px', fontWeight: '600' }}>
                    How many people will co-own this land?
                  </label>
                  <select 
                    value={numberOfBuyers}
                    onChange={handleNumberOfBuyersChange}
                    style={{ fontSize: '16px', padding: '12px' }}
                  >
                    <option value={1}>Just me (Single ownership)</option>
                    <option value={2}>2 People (Co-ownership)</option>
                    <option value={3}>3 People</option>
                    <option value={4}>4 People</option>
                    <option value={5}>5 People</option>
                    <option value={6}>6 People</option>
                    <option value={7}>7 People</option>
                    <option value={8}>8 People</option>
                    <option value={9}>9 People</option>
                    <option value={10}>10 People</option>
                  </select>
                </div>

                {/* Equal Split Option */}
                {numberOfBuyers > 1 && (
                  <div className="form-group">
                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                      <input 
                        type="checkbox"
                        checked={equalSplit}
                        onChange={(e) => setEqualSplit(e.target.checked)}
                        style={{ marginRight: '10px', width: '20px', height: '20px', cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '16px' }}>
                        Equal ownership split ({(100 / numberOfBuyers).toFixed(2)}% each)
                      </span>
                    </label>
                  </div>
                )}

              </div>
            </div>

            {/* Buyers Details */}
            <div className="card mb-3">
              <div className="card-header">
                <h3>📝 Buyer Details</h3>
              </div>
              <div className="card-body">
                
                {Array.from({ length: numberOfBuyers }).map((_, index) => (
                  <div 
                    key={index}
                    style={{
                      background: index === 0 ? '#e3f2fd' : '#f8f9fa',
                      padding: '20px',
                      borderRadius: '8px',
                      marginBottom: '15px',
                      border: index === 0 ? '2px solid #2196f3' : '1px solid #ddd'
                    }}
                  >
                    <h4 style={{ marginBottom: '15px', color: '#2c3e50' }}>
                      {index === 0 ? '👤 You (Primary Buyer)' : `👥 Co-Buyer ${index}`}
                    </h4>

                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '15px' }}>
                      {/* Name Input */}
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Full Name *</label>
                        <input
                          type="text"
                          value={index === 0 ? user.name : (buyerNames[index] || '')}
                          onChange={(e) => handleBuyerNameChange(index, e.target.value)}
                          placeholder={index === 0 ? 'Your name (auto-filled)' : `Enter co-buyer ${index} name`}
                          disabled={index === 0}
                          required
                          style={{
                            background: index === 0 ? '#e3f2fd' : 'white',
                            cursor: index === 0 ? 'not-allowed' : 'text'
                          }}
                        />
                      </div>

                      {/* Percentage Input */}
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Ownership %</label>
                        <input
                          type="number"
                          value={customPercentages[index] || ''}
                          onChange={(e) => handlePercentageChange(index, e.target.value)}
                          placeholder="0"
                          min="0.01"
                          max="100"
                          step="0.01"
                          disabled={equalSplit}
                          required
                          style={{
                            fontSize: '18px',
                            fontWeight: 'bold',
                            textAlign: 'center',
                            background: equalSplit ? '#f0f0f0' : 'white',
                            cursor: equalSplit ? 'not-allowed' : 'text'
                          }}
                        />
                      </div>
                    </div>

                    {/* Share Amount */}
                    <div style={{
                      marginTop: '15px',
                      padding: '12px',
                      background: 'white',
                      borderRadius: '5px',
                      border: '1px solid #ddd'
                    }}>
                      <strong>Share Amount:</strong>{' '}
                      <span style={{ fontSize: '18px', color: '#27ae60', fontWeight: 'bold' }}>
                        ₹{((land.price * (customPercentages[index] || 0)) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                ))}

                {/* Total Summary */}
                <div style={{
                  background: isValidTotal ? '#d4edda' : '#fff3cd',
                  padding: '20px',
                  borderRadius: '8px',
                  border: `3px solid ${isValidTotal ? '#28a745' : '#ffc107'}`,
                  marginTop: '20px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <strong style={{ fontSize: '18px' }}>Total Ownership:</strong>
                    <strong style={{ fontSize: '24px', color: isValidTotal ? '#28a745' : '#ffc107' }}>
                      {totalPercentage.toFixed(2)}%
                      {isValidTotal && ' ✓'}
                    </strong>
                  </div>
                  {!isValidTotal && (
                    <p style={{ margin: 0, fontSize: '14px', color: '#856404' }}>
                      ⚠️ Total must equal 100% to submit the request
                    </p>
                  )}
                </div>

              </div>
            </div>

            {/* Submit Button */}
            <div className="card" style={{
              background: isValidTotal ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : '#95a5a6',
              color: 'white',
              border: 'none'
            }}>
              <div className="card-body" style={{ textAlign: 'center', padding: '30px' }}>
                <h3 style={{ color: 'white', marginBottom: '15px' }}>
                  Ready to Submit?
                </h3>
                <p style={{ marginBottom: '20px', fontSize: '14px' }}>
                  {isValidTotal 
                    ? 'Your purchase request will be sent to the admin for approval.' 
                    : 'Please ensure all details are correct and total ownership equals 100%.'}
                </p>
                
                <button
                  type="submit"
                  className="btn"
                  disabled={!isValidTotal || submitting}
                  style={{
                    width: '100%',
                    maxWidth: '400px',
                    fontSize: '18px',
                    padding: '15px',
                    background: isValidTotal ? '#28a745' : '#6c757d',
                    color: 'white',
                    border: 'none',
                    cursor: isValidTotal && !submitting ? 'pointer' : 'not-allowed',
                    opacity: isValidTotal && !submitting ? 1 : 0.6,
                    fontWeight: 'bold'
                  }}
                >
                  {submitting ? '⏳ Submitting Request...' : '✅ Submit Purchase Request'}
                </button>

                <div style={{ marginTop: '15px', fontSize: '13px', opacity: 0.9 }}>
                  <p style={{ margin: 0 }}>
                    📋 Number of buyers: {numberOfBuyers}
                  </p>
                  <p style={{ margin: '5px 0 0 0' }}>
                    💰 Total amount: ₹{land.price.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

          </form>
        )}

        {/* Back Button */}
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <button
            className="btn btn-secondary"
            onClick={() => navigate(-1)}
          >
            ← Back to Lands
          </button>
        </div>

      </div>
    </div>
  );
};

export default BuyLand;