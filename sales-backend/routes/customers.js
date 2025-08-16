const express = require('express');
const Customer = require('../models/Customer');
const SaleSession = require('../models/SaleSession');

const router = express.Router();

// Get customers for salesperson/organization
router.get('/', async (req, res) => {
  try {
    const { salespersonId, organizationId, search } = req.query;

    let query = {};
    if (salespersonId) {
      query.createdBy = salespersonId;
    }
    if (organizationId) {
      query.organizationId = organizationId;
    }
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const customers = await Customer.find(query)
      .populate('createdBy', 'name')
      .sort({ lastContactDate: -1 });

    res.json({
      success: true,
      customers
    });
  } catch (error) {
    console.error('Customers fetch error:', error);
    res.status(500).json({
      error: 'Failed to fetch customers',
      message: error.message
    });
  }
});

// Get customer by ID with sessions
router.get('/:customerId', async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.customerId)
      .populate('createdBy', 'name organizationName');

    if (!customer) {
      return res.status(404).json({
        error: 'Customer not found'
      });
    }

    // Get customer's sessions
    const sessions = await SaleSession.find({ customer: customer._id })
      .populate('salesperson', 'name')
      .sort({ sessionDate: -1 });

    res.json({
      success: true,
      customer: {
        ...customer.toObject(),
        sessions
      }
    });
  } catch (error) {
    console.error('Customer fetch error:', error);
    res.status(500).json({
      error: 'Failed to fetch customer',
      message: error.message
    });
  }
});

// Update customer notes
router.patch('/:customerId/notes', async (req, res) => {
  try {
    const { notes } = req.body;
    
    const customer = await Customer.findByIdAndUpdate(
      req.params.customerId,
      { notes },
      { new: true }
    );

    if (!customer) {
      return res.status(404).json({
        error: 'Customer not found'
      });
    }

    res.json({
      success: true,
      customer
    });
  } catch (error) {
    console.error('Customer update error:', error);
    res.status(500).json({
      error: 'Failed to update customer',
      message: error.message
    });
  }
});

module.exports = router;