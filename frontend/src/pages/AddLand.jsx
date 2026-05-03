import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const AddLand = () => {
  const [formData, setFormData] = useState({
    landId: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    area: '',
    price: ''
  });
  const [file, setFile] = useState(null);
  const [nominees, setNominees] = useState([]);
  const [currentNominee, setCurrentNominee] = useState({
    name: '',
    relation: '',
    phone: '',
    percentage: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleNomineeChange = (e) => {
    setCurrentNominee({ ...currentNominee, [e.target.name]: e.target.value });
  };

  const addNominee = () => {
    if (!currentNominee.name || !currentNominee.percentage) {
      alert('Please fill nominee details');
      return;
    }

    const totalPercentage = nominees.reduce((sum, n) => sum + parseFloat(n.percentage), 0) + parseFloat(currentNominee.percentage);
    
    if (totalPercentage > 100) {
      alert('Total percentage cannot exceed 100%');
      return;
    }

    setNominees([...nominees, currentNominee]);
    setCurrentNominee({ name: '', relation: '', phone: '', percentage: '' });
  };

  const removeNominee = (index) => {
    setNominees(nominees.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!file) {
      setError('Please upload ownership proof');
      return;
    }

    if (nominees.length > 0) {
      const totalPercentage = nominees.reduce((sum, n) => sum + parseFloat(n.percentage), 0);
      if (totalPercentage !== 100) {
        setError('Total nominee percentage must equal 100%');
        return;
      }
    }

    setLoading(true);

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      data.append(key, formData[key]);
    });
    data.append('ownershipProof', file);
    data.append('nominees', JSON.stringify(nominees));

    try {
      await axios.post('/api/land/register', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setSuccess('Land registered successfully! Awaiting admin approval.');
      setTimeout(() => navigate('/'), 2000);
    } catch (error) {
      setError(error.response?.data?.message || 'Error registering land');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="form-container" style={{maxWidth: '700px'}}>
        <h2 className="text-center mb-2">Register New Land</h2>
        
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Land ID / Survey Number *</label>
            <input
              type="text"
              name="landId"
              value={formData.landId}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Address *</label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              required
            />
          </div>

          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px'}}>
            <div className="form-group">
              <label>City *</label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>State *</label>
              <input
                type="text"
                name="state"
                value={formData.state}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px'}}>
            <div className="form-group">
              <label>Pincode *</label>
              <input
                type="text"
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Area (sq.ft) *</label>
              <input
                type="number"
                name="area"
                value={formData.area}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Price (₹) *</label>
            <input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Ownership Proof (PDF/Image) *</label>
            <input
              type="file"
              onChange={handleFileChange}
              accept=".pdf,.jpg,.jpeg,.png"
              required
            />
          </div>

          <hr style={{margin: '20px 0'}} />

          <h3>Nominees (Optional - for inheritance)</h3>
          
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px'}}>
            <div className="form-group">
              <label>Nominee Name</label>
              <input
                type="text"
                name="name"
                value={currentNominee.name}
                onChange={handleNomineeChange}
              />
            </div>

            <div className="form-group">
              <label>Relation</label>
              <input
                type="text"
                name="relation"
                value={currentNominee.relation}
                onChange={handleNomineeChange}
              />
            </div>
          </div>

          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px'}}>
            <div className="form-group">
              <label>Phone</label>
              <input
                type="tel"
                name="phone"
                value={currentNominee.phone}
                onChange={handleNomineeChange}
              />
            </div>

            <div className="form-group">
              <label>Percentage (%)</label>
              <input
                type="number"
                name="percentage"
                value={currentNominee.percentage}
                onChange={handleNomineeChange}
                min="0"
                max="100"
              />
            </div>
          </div>

          <button 
            type="button"
            className="btn btn-secondary"
            onClick={addNominee}
            style={{marginBottom: '15px'}}
          >
            + Add Nominee
          </button>

          {nominees.length > 0 && (
            <div style={{marginBottom: '20px'}}>
              <h4>Added Nominees:</h4>
              {nominees.map((nominee, index) => (
                <div key={index} style={{
                  padding: '10px',
                  background: '#f8f9fa',
                  borderRadius: '5px',
                  marginBottom: '10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span>
                    {nominee.name} ({nominee.relation}) - {nominee.percentage}%
                  </span>
                  <button 
                    type="button"
                    className="btn btn-danger"
                    onClick={() => removeNominee(index)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{width: '100%'}}
            disabled={loading}
          >
            {loading ? 'Registering...' : 'Register Land'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddLand;