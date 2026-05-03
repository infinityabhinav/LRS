import React from 'react';

const LandCard = ({ land, actions }) => {
  return (
    <div className="land-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
        <h3 style={{ margin: 0 }}>Land ID: {land.landId}</h3>
        <span className={`land-status ${land.status}`}>
          {land.status.replace('-', ' ').toUpperCase()}
        </span>
      </div>
      
      <div style={{ marginTop: '15px', fontSize: '14px' }}>
        <p><strong>📍 Location:</strong> {land.location.address}, {land.location.city}</p>
        <p><strong>📏 Area:</strong> {land.area.value} {land.area.unit}</p>
        <p><strong>💰 Price:</strong> ₹{land.price.toLocaleString()}</p>
        
        {/* Show all owners */}
        {land.owners && land.owners.length > 0 && (
          <div style={{ marginTop: '10px' }}>
            <strong>👥 Owner{land.owners.length > 1 ? 's' : ''}:</strong>
            <div style={{ marginLeft: '10px', marginTop: '5px' }}>
              {land.owners.map((owner, index) => (
                <div 
                  key={index}
                  style={{ 
                    background: '#f0f0f0', 
                    padding: '5px 10px', 
                    borderRadius: '5px',
                    marginBottom: '5px',
                    fontSize: '13px'
                  }}
                >
                  <span>{owner.name}</span>
                  {owner.percentage && (
                    <span style={{
                      marginLeft: '8px',
                      padding: '2px 6px',
                      background: '#3498db',
                      color: 'white',
                      borderRadius: '3px',
                      fontSize: '11px',
                      fontWeight: '600'
                    }}>
                      {owner.percentage}%
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {actions && (
        <div className="card-footer">
          {actions}
        </div>
      )}
    </div>
  );
};

export default LandCard;