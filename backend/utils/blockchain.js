const crypto = require('crypto');
const Transaction = require('../models/Transaction');

class BlockchainUtils {
  
  // Generate SHA256 hash
  static generateHash(data) {
    return crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
  }

  // Create a new block (transaction)
  static async createBlock(transactionData) {
    try {
      // Get the last block
      const lastBlock = await Transaction.findOne().sort({ blockIndex: -1 });
      
      const blockIndex = lastBlock ? lastBlock.blockIndex + 1 : 0;
      const previousHash = lastBlock ? lastBlock.currentHash : '0';
      
      const blockData = {
        blockIndex,
        timestamp: new Date(),
        transactionData,
        previousHash
      };
      
      // Generate current hash
      const currentHash = this.generateHash(blockData);
      
      // Create and save transaction
      const transaction = new Transaction({
        ...blockData,
        currentHash,
        nonce: Math.floor(Math.random() * 1000000)
      });
      
      await transaction.save();
      
      console.log(`✅ Block ${blockIndex} created with hash: ${currentHash}`);
      return transaction;
      
    } catch (error) {
      console.error('❌ Error creating block:', error.message);
      throw error;
    }
  }

  // Validate blockchain integrity
  static async validateChain() {
    try {
      const chain = await Transaction.find().sort({ blockIndex: 1 });
      
      for (let i = 1; i < chain.length; i++) {
        const currentBlock = chain[i];
        const previousBlock = chain[i - 1];
        
        // Recalculate hash
        const recalculatedHash = this.generateHash({
          blockIndex: currentBlock.blockIndex,
          timestamp: currentBlock.timestamp,
          transactionData: currentBlock.transactionData,
          previousHash: currentBlock.previousHash
        });
        
        // Check if hash matches
        if (currentBlock.currentHash !== recalculatedHash) {
          return {
            valid: false,
            message: `Block ${currentBlock.blockIndex} has been tampered!`
          };
        }
        
        // Check if previous hash matches
        if (currentBlock.previousHash !== previousBlock.currentHash) {
          return {
            valid: false,
            message: `Block ${currentBlock.blockIndex} has invalid previous hash!`
          };
        }
      }
      
      return {
        valid: true,
        message: 'Blockchain is valid and intact!'
      };
      
    } catch (error) {
      console.error('❌ Error validating chain:', error.message);
      throw error;
    }
  }

  // Get transaction history for a specific land
  static async getLandHistory(landId) {
    try {
      const transactions = await Transaction.find({
        'transactionData.landId': landId
      })
      .sort({ blockIndex: 1 })
      .populate('transactionData.from', 'name email')
      .populate('transactionData.to.userId', 'name email');
      
      return transactions;
    } catch (error) {
      console.error('❌ Error fetching land history:', error.message);
      throw error;
    }
  }
}

module.exports = BlockchainUtils;