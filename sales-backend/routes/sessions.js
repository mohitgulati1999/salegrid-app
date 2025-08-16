const express = require('express');
const SaleSession = require('../models/SaleSession');
const Customer = require('../models/Customer');
const User = require('../models/User');

const router = express.Router();

// Create new sale session
router.post('/', async (req, res) => {
  try {
    const {
      salespersonId,
      customerName,
      customerPhone,
      transcript,
      duration,
      organizationId,
      zoneId,
      storeId
    } = req.body;

    // Validate required fields
    if (!salespersonId || !customerName || !customerPhone || !transcript || !duration) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Salesperson ID, customer details, transcript, and duration are required'
      });
    }

    // Verify salesperson exists
    const salesperson = await User.findById(salespersonId);
    if (!salesperson) {
      return res.status(404).json({
        error: 'Salesperson not found'
      });
    }

    // Find or create customer
    let customer = await Customer.findOne({
      name: customerName,
      phone: customerPhone,
      organizationId: organizationId || salesperson.organizationId
    });

    if (!customer) {
      customer = new Customer({
        name: customerName,
        phone: customerPhone,
        organizationId: organizationId || salesperson.organizationId,
        zoneId: zoneId || salesperson.zoneId,
        storeId: storeId || salesperson.storeId,
        createdBy: salespersonId
      });
      await customer.save();
    }

    // Update customer stats
    customer.totalSessions += 1;
    customer.lastContactDate = new Date();
    await customer.save();

    // Create sale session
    const session = new SaleSession({
      salesperson: salespersonId,
      customer: customer._id,
      customerName,
      customerPhone,
      transcript,
      duration,
      organizationId: organizationId || salesperson.organizationId,
      zoneId: zoneId || salesperson.zoneId,
      storeId: storeId || salesperson.storeId
    });

    await session.save();

    res.json({
      success: true,
      session: {
        id: session._id,
        customerName: session.customerName,
        customerPhone: session.customerPhone,
        duration: session.duration,
        sessionDate: session.sessionDate
      }
    });
  } catch (error) {
    console.error('Session creation error:', error);
    res.status(500).json({
      error: 'Failed to create session',
      message: error.message
    });
  }
});

// Get sessions for salesperson
router.get('/salesperson/:salespersonId', async (req, res) => {
  try {
    const { salespersonId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const sessions = await SaleSession.find({ salesperson: salespersonId })
      .populate('customer', 'name phone')
      .sort({ sessionDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await SaleSession.countDocuments({ salesperson: salespersonId });

    res.json({
      success: true,
      sessions,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Sessions fetch error:', error);
    res.status(500).json({
      error: 'Failed to fetch sessions',
      message: error.message
    });
  }
});

// Get session by ID
router.get('/:sessionId', async (req, res) => {
  try {
    const session = await SaleSession.findById(req.params.sessionId)
      .populate('salesperson', 'name organizationName')
      .populate('customer', 'name phone');

    if (!session) {
      return res.status(404).json({
        error: 'Session not found'
      });
    }

    res.json({
      success: true,
      session
    });
  } catch (error) {
    console.error('Session fetch error:', error);
    res.status(500).json({
      error: 'Failed to fetch session',
      message: error.message
    });
  }
});

// Get dashboard stats for salesperson
router.get('/stats/:salespersonId', async (req, res) => {
  try {
    const { salespersonId } = req.params;

    // Get total sessions
    const totalSessions = await SaleSession.countDocuments({ salesperson: salespersonId });

    // Get analytics for performance calculation
    const Analytics = require('../models/Analytics');
    const analytics = await Analytics.find({ salesperson: salespersonId });
    
    let bestPerformance = 0;
    let worstPerformance = 100;

    if (analytics.length > 0) {
      const scores = analytics.map(a => a.pitchScore);
      bestPerformance = Math.max(...scores);
      worstPerformance = Math.min(...scores);
    }

    res.json({
      success: true,
      stats: {
        totalSessions,
        bestPerformance,
        worstPerformance
      }
    });
  } catch (error) {
    console.error('Stats fetch error:', error);
    res.status(500).json({
      error: 'Failed to fetch stats',
      message: error.message
    });
  }
});

module.exports = router;