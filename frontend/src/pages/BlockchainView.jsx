import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BlockchainView = () => {
  const [chain, setChain] = useState([]);
  const [lands, setLands] = useState([]);
  const [selectedLand, setSelectedLand] = useState(null);
  const [landTransactions, setLandTransactions] = useState([]);
  const [validation, setValidation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    fetchBlockchain();
  }, []);

  const fetchBlockchain = async () => {
    try {
      const res = await axios.get('/api/blockchain/chain');
      setChain(res.data.chain);
      
      // Extract unique lands from transactions
      const uniqueLands = {};
      res.data.chain.forEach(block => {
        if (block.transactionData.landId) {
          const landId = block.transactionData.landId._id || block.transactionData.landId;
          if (!uniqueLands[landId]) {
            uniqueLands[landId] = {
              _id: landId,
              landId: block.transactionData.details?.landId || 'Unknown',
              location: block.transactionData.details?.location || {},
              transactionCount: 0
            };
          }
          uniqueLands[landId].transactionCount++;
        }
      });
      
      setLands(Object.values(uniqueLands));
    } catch (error) {
      console.error('Error fetching blockchain:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleValidate = async () => {
    try {
      const res = await axios.get('/api/blockchain/validate');
      setValidation(res.data);
      setTimeout(() => setValidation(null), 5000);
    } catch (error) {
      console.error('Error validating blockchain:', error);
    }
  };

  const handleLandClick = async (land) => {
    setSelectedLand(land);
    setShowPopup(true);
    
    // Filter transactions for this land
    const filtered = chain.filter(block => {
      const blockLandId = block.transactionData.landId?._id || block.transactionData.landId;
      return blockLandId === land._id;
    });
    
    setLandTransactions(filtered);
  };

  const closePopup = () => {
    setShowPopup(false);
    setSelectedLand(null);
    setLandTransactions([]);
  };

  const getTransactionIcon = (type) => {
    switch(type) {
      case 'land-registration': return '📝';
      case 'land-transfer': return '🔄';
      case 'ownership-change': return '👤';
      case 'inheritance': return '👨‍👩‍👧';
      default: return '📋';
    }
  };

  const getTransactionColor = (type) => {
    switch(type) {
      case 'land-registration': return '#3498db';
      case 'land-transfer': return '#27ae60';
      case 'ownership-change': return '#f39c12';
      case 'inheritance': return '#9b59b6';
      default: return '#95a5a6';
    }
  };

  if (loading) {
    return <div className="loading">Loading blockchain...</div>;
  }

  return (
    <div className="container">
      <div className="dashboard-header">
        <div>
          <h1>🔗 Blockchain Transaction History</h1>
          <p style={{ color: '#666', marginTop: '5px' }}>
            Immutable ledger of all land transactions
          </p>
        </div>
        <button 
          className="btn btn-primary"
          onClick={handleValidate}
        >
          ✅ Validate Chain Integrity
        </button>
      </div>

      {/* Validation Result */}
      {validation && (
        <div className={validation.valid ? 'success-message' : 'error-message'}>
          {validation.valid ? '✅' : '❌'} {validation.message}
        </div>
      )}

      {/* Stats */}
      <div className="dashboard-stats" style={{ marginBottom: '30px' }}>
        <div className="stat-card">
          <h3>Total Blocks</h3>
          <div className="stat-value">{chain.length}</div>
        </div>
        <div className="stat-card">
          <h3>Registered Lands</h3>
          <div className="stat-value">{lands.length}</div>
        </div>
        <div className="stat-card">
          <h3>Chain Status</h3>
          <div className="stat-value" style={{ fontSize: '20px', color: '#27ae60' }}>
            {validation?.valid !== false ? '✅ Valid' : '❌ Invalid'}
          </div>
        </div>
        <div className="stat-card">
          <h3>Immutability</h3>
          <div className="stat-value" style={{ fontSize: '20px', color: '#3498db' }}>
            🔒 Secured
          </div>
        </div>
      </div>

      {/* Land Cards Grid */}
      <div className="card">
        <div className="card-header">
          <h3>📋 Lands in Blockchain</h3>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#666' }}>
            Click on any land to view its complete transaction history
          </p>
        </div>
        <div className="card-body">
          {lands.length === 0 ? (
            <div className="empty-state">
              <h3>No transactions yet</h3>
              <p>Blockchain is empty</p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: '20px'
            }}>
              {lands.map((land, index) => (
                <div
                  key={land._id}
                  onClick={() => handleLandClick(land)}
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    padding: '20px',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-5px)';
                    e.currentTarget.style.boxShadow = '0 8px 15px rgba(0,0,0,0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
                  }}
                >
                  <div style={{
                    background: 'rgba(255,255,255,0.2)',
                    padding: '10px',
                    borderRadius: '8px',
                    marginBottom: '15px',
                    textAlign: 'center'
                  }}>
                    <h3 style={{ 
                      margin: 0, 
                      fontSize: '18px',
                      fontFamily: 'monospace',
                      letterSpacing: '1px'
                    }}>
                      {land.landId}
                    </h3>
                  </div>
                  
                  <div style={{ fontSize: '14px', marginBottom: '10px' }}>
                    <strong>📍 Location:</strong><br />
                    {land.location?.city || 'Unknown'}
                  </div>
                  
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '15px',
                    paddingTop: '15px',
                    borderTop: '1px solid rgba(255,255,255,0.3)'
                  }}>
                    <span style={{ fontSize: '13px' }}>
                      🔗 {land.transactionCount} Transaction{land.transactionCount > 1 ? 's' : ''}
                    </span>
                    <span style={{ fontSize: '20px' }}>→</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transaction Popup */}
      {showPopup && selectedLand && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
          onClick={closePopup}
        >
          <div 
            style={{
              background: 'white',
              borderRadius: '15px',
              maxWidth: '900px',
              width: '100%',
              maxHeight: '90vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Popup Header */}
            <div style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '25px',
              borderRadius: '15px 15px 0 0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ margin: '0 0 10px 0' }}>
                    🔗 Blockchain History
                  </h2>
                  <div style={{
                    background: 'rgba(255,255,255,0.2)',
                    padding: '8px 15px',
                    borderRadius: '8px',
                    display: 'inline-block',
                    fontFamily: 'monospace',
                    fontSize: '16px',
                    letterSpacing: '1px'
                  }}>
                    {selectedLand.landId}
                  </div>
                </div>
                <button
                  onClick={closePopup}
                  style={{
                    background: 'rgba(255,255,255,0.2)',
                    border: 'none',
                    color: 'white',
                    fontSize: '24px',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,0.3)'}
                  onMouseLeave={(e) => e.target.style.background = 'rgba(255,255,255,0.2)'}
                >
                  ×
                </button>
              </div>
            </div>

            {/* Popup Content */}
            <div style={{
              padding: '25px',
              overflowY: 'auto',
              flex: 1
            }}>
              <div style={{ marginBottom: '20px' }}>
                <p style={{ color: '#666', margin: 0 }}>
                  <strong>{landTransactions.length}</strong> transaction{landTransactions.length > 1 ? 's' : ''} found in the blockchain
                </p>
              </div>

              {/* Transaction Timeline */}
              <div style={{ position: 'relative' }}>
                {/* Timeline Line */}
                <div style={{
                  position: 'absolute',
                  left: '30px',
                  top: '20px',
                  bottom: '20px',
                  width: '3px',
                  background: 'linear-gradient(to bottom, #3498db, #9b59b6)',
                  borderRadius: '10px'
                }}></div>

                {landTransactions.map((block, index) => {
                  const txType = block.transactionData.type;
                  const txColor = getTransactionColor(txType);
                  
                  return (
                    <div
                      key={block._id}
                      style={{
                        position: 'relative',
                        marginBottom: '30px',
                        paddingLeft: '70px'
                      }}
                    >
                      {/* Timeline Dot */}
                      <div style={{
                        position: 'absolute',
                        left: '18px',
                        top: '10px',
                        width: '25px',
                        height: '25px',
                        borderRadius: '50%',
                        background: txColor,
                        border: '4px solid white',
                        boxShadow: '0 0 0 3px ' + txColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        zIndex: 1
                      }}>
                        {getTransactionIcon(txType)}
                      </div>

                      {/* Transaction Card */}
                      <div style={{
                        background: '#f8f9fa',
                        border: `2px solid ${txColor}`,
                        borderRadius: '12px',
                        padding: '20px',
                        transition: 'transform 0.2s',
                      }}>
                        {/* Card Header */}
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'start',
                          marginBottom: '15px',
                          paddingBottom: '15px',
                          borderBottom: '2px solid #e0e0e0'
                        }}>
                          <div>
                            <div style={{
                              display: 'inline-block',
                              background: txColor,
                              color: 'white',
                              padding: '5px 12px',
                              borderRadius: '5px',
                              fontSize: '13px',
                              fontWeight: '600',
                              marginBottom: '8px'
                            }}>
                              {getTransactionIcon(txType)} {txType.replace('-', ' ').toUpperCase()}
                            </div>
                            <div style={{ fontSize: '12px', color: '#666' }}>
                              Block #{block.blockIndex}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', fontSize: '13px', color: '#666' }}>
                            📅 {new Date(block.timestamp).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </div>

                        {/* Transaction Details */}
                        <div style={{ marginBottom: '15px' }}>
                          {block.transactionData.from && (
                            <div style={{ marginBottom: '8px' }}>
                              <strong style={{ color: '#e74c3c' }}>📤 From:</strong>{' '}
                              <span style={{ color: '#555' }}>
                                {block.transactionData.from.name || block.transactionData.from.email || 'N/A'}
                              </span>
                            </div>
                          )}
                          
                          {block.transactionData.to && block.transactionData.to.length > 0 && (
                            <div style={{ marginBottom: '8px' }}>
                              <strong style={{ color: '#27ae60' }}>📥 To:</strong>{' '}
                              <div style={{ marginLeft: '20px', marginTop: '5px' }}>
                                {block.transactionData.to.map((recipient, idx) => (
                                  <div key={idx} style={{ 
                                    background: 'white', 
                                    padding: '8px 12px', 
                                    borderRadius: '5px',
                                    marginBottom: '5px',
                                    border: '1px solid #e0e0e0'
                                  }}>
                                    <span style={{ color: '#555' }}>
                                      {recipient.userId?.name || recipient.userId?.email || 'Unknown'}
                                    </span>
                                    {recipient.percentage && (
                                      <span style={{
                                        background: '#e3f2fd',
                                        padding: '2px 8px',
                                        borderRadius: '3px',
                                        marginLeft: '10px',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#1976d2'
                                      }}>
                                        {recipient.percentage}%
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {block.transactionData.details && (
                            <div style={{ marginTop: '10px' }}>
                              <strong>ℹ️ Details:</strong>
                              <div style={{ 
                                background: 'white',
                                padding: '10px',
                                borderRadius: '5px',
                                marginTop: '5px',
                                fontSize: '13px',
                                color: '#666',
                                border: '1px solid #e0e0e0'
                              }}>
                                {block.transactionData.details.landId && (
                                  <div>📋 Land ID: {block.transactionData.details.landId}</div>
                                )}
                                {block.transactionData.details.location && (
                                  <div>📍 Location: {block.transactionData.details.location.city}, {block.transactionData.details.location.state}</div>
                                )}
                                {block.transactionData.details.area && (
                                  <div>📏 Area: {block.transactionData.details.area.value} {block.transactionData.details.area.unit}</div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Hash Information */}
                        <div style={{
                          background: 'white',
                          padding: '12px',
                          borderRadius: '8px',
                          border: '1px solid #e0e0e0'
                        }}>
                          <div style={{ marginBottom: '8px' }}>
                            <strong style={{ fontSize: '12px', color: '#666' }}>Previous Hash:</strong>
                            <div style={{
                              fontFamily: 'monospace',
                              fontSize: '11px',
                              color: '#999',
                              wordBreak: 'break-all',
                              marginTop: '3px'
                            }}>
                              {block.previousHash}
                            </div>
                          </div>
                          <div>
                            <strong style={{ fontSize: '12px', color: '#666' }}>Current Hash:</strong>
                            <div style={{
                              fontFamily: 'monospace',
                              fontSize: '11px',
                              color: '#2c3e50',
                              wordBreak: 'break-all',
                              marginTop: '3px',
                              fontWeight: '600'
                            }}>
                              {block.currentHash}
                            </div>
                          </div>
                        </div>

                        {/* Nonce */}
                        <div style={{ 
                          marginTop: '10px', 
                          fontSize: '12px', 
                          color: '#999',
                          textAlign: 'right'
                        }}>
                          🔢 Nonce: {block.nonce}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Popup Footer */}
            <div style={{
              padding: '20px',
              borderTop: '2px solid #eee',
              textAlign: 'center',
              background: '#f8f9fa'
            }}>
              <button
                className="btn btn-primary"
                onClick={closePopup}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BlockchainView;