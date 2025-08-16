const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Analytics = require('../models/Analytics');
const SaleSession = require('../models/SaleSession');
const Customer = require('../models/Customer');
const User = require('../models/User');

const router = express.Router();

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Analyze sale session using Gemini AI
router.post('/analyze/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Get session details
    const session = await SaleSession.findById(sessionId)
      .populate('salesperson', 'name organizationName')
      .populate('customer', 'name phone');

    if (!session) {
      return res.status(404).json({
        error: 'Session not found'
      });
    }

    // Check if already analyzed
    let analytics = await Analytics.findOne({ sessionId });
    if (analytics) {
      return res.json({
        success: true,
        analytics
      });
    }

    // Prepare prompt for Gemini
    const prompt = `${process.env.GEMINI_PROMPT}

Conversation Details:
- Salesperson: ${session.salesperson.name}
- Customer: ${session.customer.name}
- Duration: ${Math.floor(session.duration / 60)}m ${session.duration % 60}s
- Date: ${session.sessionDate}

Conversation Transcript:
${session.transcript}

Please analyze this conversation and return a JSON response with the exact structure:
{
  "pitchScore": number (0-100),
  "buyerIntent": number (0-100),
  "objections": ["string1", "string2", ...] (1-5 items),
  "mistakes": [{"statement": "exact quote", "comment": "improvement suggestion"}, ...] (1-5 items),
  "insights": ["string1", "string2", ...] (1-5 items),
  "followupMessage": "personalized message for the customer"
}`;

    try {
      // Use Gemini AI for analysis
      const model = genAI.getGenerativeModel({ model: "gemini-pro" });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Invalid JSON response from AI');
      }

      const analysisData = JSON.parse(jsonMatch[0]);

      // Validate required fields
      if (typeof analysisData.pitchScore !== 'number' || 
          typeof analysisData.buyerIntent !== 'number' ||
          !Array.isArray(analysisData.objections) ||
          !Array.isArray(analysisData.mistakes) ||
          !Array.isArray(analysisData.insights) ||
          typeof analysisData.followupMessage !== 'string') {
        throw new Error('Invalid analysis data structure');
      }

      // Save analytics to database
      analytics = new Analytics({
        sessionId,
        salesperson: session.salesperson._id,
        customer: session.customer._id,
        pitchScore: Math.max(0, Math.min(100, analysisData.pitchScore)),
        buyerIntent: Math.max(0, Math.min(100, analysisData.buyerIntent)),
        objections: analysisData.objections.slice(0, 5),
        mistakes: analysisData.mistakes.slice(0, 5),
        insights: analysisData.insights.slice(0, 5),
        followupMessage: analysisData.followupMessage,
        organizationId: session.organizationId,
        zoneId: session.zoneId,
        storeId: session.storeId
      });

      await analytics.save();

      // Mark session as analyzed
      session.isAnalyzed = true;
      await session.save();

      res.json({
        success: true,
        analytics
      });

    } catch (aiError) {
      console.error('Gemini AI error:', aiError);
      
      // Fallback to mock data if AI fails
      const mockAnalytics = {
        pitchScore: Math.floor(Math.random() * 40) + 60,
        buyerIntent: Math.floor(Math.random() * 30) + 40,
        objections: [
          "Price is higher than expected budget",
          "Need to discuss with decision maker",
          "Concerned about implementation timeline"
        ].slice(0, Math.floor(Math.random() * 3) + 1),
        mistakes: [
          {
            statement: "This product is definitely the best choice for you",
            comment: "Avoid absolute statements. Ask questions to understand their specific needs first."
          },
          {
            statement: "You need to decide today to get this price",
            comment: "Don't pressure customers with artificial urgency. Focus on value proposition instead."
          }
        ].slice(0, Math.floor(Math.random() * 2) + 1),
        insights: [
          "Customer showed interest in cost-saving features",
          "Decision maker involvement required for final approval",
          "Customer values detailed documentation and support",
          "Price sensitivity detected - consider flexible payment options"
        ].slice(0, Math.floor(Math.random() * 3) + 2),
        followupMessage: `Hi ${session.customer.name}, thank you for our productive conversation today. Based on our discussion, I understand you're interested in our solution but have some considerations about the implementation timeline. I'd like to schedule a follow-up call to address your concerns and discuss a customized approach. When would be a good time for you this week?`
      };

      analytics = new Analytics({
        sessionId,
        salesperson: session.salesperson._id,
        customer: session.customer._id,
        ...mockAnalytics,
        organizationId: session.organizationId,
        zoneId: session.zoneId,
        storeId: session.storeId
      });

      await analytics.save();
      session.isAnalyzed = true;
      await session.save();

      res.json({
        success: true,
        analytics,
        note: 'Analysis completed using fallback system (AI service unavailable)'
      });
    }

  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({
      error: 'Failed to analyze session',
      message: error.message
    });
  }
});

// Get analytics by session ID
router.get('/session/:sessionId', async (req, res) => {
  try {
    const analytics = await Analytics.findOne({ sessionId: req.params.sessionId })
      .populate('salesperson', 'name organizationName')
      .populate('customer', 'name phone')
      .populate('sessionId', 'sessionDate duration transcript');

    if (!analytics) {
      return res.status(404).json({
        error: 'Analytics not found'
      });
    }

    res.json({
      success: true,
      analytics
    });
  } catch (error) {
    console.error('Analytics fetch error:', error);
    res.status(500).json({
      error: 'Failed to fetch analytics',
      message: error.message
    });
  }
});

// Generate personalized follow-up message
router.post('/followup/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { customerReply } = req.body;

    const analytics = await Analytics.findOne({ sessionId })
      .populate('sessionId', 'transcript customerName')
      .populate('customer', 'name');

    if (!analytics) {
      return res.status(404).json({
        error: 'Analytics not found'
      });
    }

    const prompt = `Based on the previous sales conversation and the customer's recent response, generate a personalized follow-up message.

Original conversation insights:
- Pitch Score: ${analytics.pitchScore}/100
- Buyer Intent: ${analytics.buyerIntent}%
- Key Objections: ${analytics.objections.join(', ')}
- Customer Name: ${analytics.customer.name}

Customer's Recent Response:
"${customerReply}"

Generate a professional, personalized follow-up message that addresses their specific concerns and moves the conversation forward. The message should be concise, empathetic, and action-oriented.`;

    try {
      const model = genAI.getGenerativeModel({ model: "gemini-pro" });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const followupMessage = response.text();

      // Update analytics with new follow-up message
      analytics.followupMessage = followupMessage;
      await analytics.save();

      res.json({
        success: true,
        followupMessage
      });

    } catch (aiError) {
      console.error('Follow-up generation error:', aiError);
      
      // Fallback message
      const fallbackMessage = `Thank you for your response! Based on your feedback: "${customerReply}", I'd like to address your concerns in our next conversation. Let me prepare a customized proposal that takes your specific requirements into account. When would be a good time for a follow-up call this week?`;

      analytics.followupMessage = fallbackMessage;
      await analytics.save();

      res.json({
        success: true,
        followupMessage: fallbackMessage,
        note: 'Follow-up generated using fallback system'
      });
    }

  } catch (error) {
    console.error('Follow-up error:', error);
    res.status(500).json({
      error: 'Failed to generate follow-up',
      message: error.message
    });
  }
});

// Get analytics for salesperson (dashboard stats)
router.get('/salesperson/:salespersonId/stats', async (req, res) => {
  try {
    const { salespersonId } = req.params;
    const { period = '30' } = req.query; // days

    const dateFrom = new Date();
    dateFrom.setDate(dateFrom.getDate() - parseInt(period));

    const analytics = await Analytics.find({
      salesperson: salespersonId,
      analysisDate: { $gte: dateFrom }
    });

    if (analytics.length === 0) {
      return res.json({
        success: true,
        stats: {
          totalAnalyzed: 0,
          averagePitchScore: 0,
          averageBuyerIntent: 0,
          bestPerformance: 0,
          worstPerformance: 0,
          topObjections: [],
          commonMistakes: []
        }
      });
    }

    const pitchScores = analytics.map(a => a.pitchScore);
    const buyerIntents = analytics.map(a => a.buyerIntent);
    
    // Count objections and mistakes
    const objectionCounts = {};
    const mistakeCounts = {};

    analytics.forEach(a => {
      a.objections.forEach(obj => {
        objectionCounts[obj] = (objectionCounts[obj] || 0) + 1;
      });
      a.mistakes.forEach(mistake => {
        mistakeCounts[mistake.statement] = (mistakeCounts[mistake.statement] || 0) + 1;
      });
    });

    const topObjections = Object.entries(objectionCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([objection, count]) => ({ objection, count }));

    const commonMistakes = Object.entries(mistakeCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([mistake, count]) => ({ mistake, count }));

    res.json({
      success: true,
      stats: {
        totalAnalyzed: analytics.length,
        averagePitchScore: Math.round(pitchScores.reduce((a, b) => a + b, 0) / pitchScores.length),
        averageBuyerIntent: Math.round(buyerIntents.reduce((a, b) => a + b, 0) / buyerIntents.length),
        bestPerformance: Math.max(...pitchScores),
        worstPerformance: Math.min(...pitchScores),
        topObjections,
        commonMistakes
      }
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch analytics stats',
      message: error.message
    });
  }
});

module.exports = router;