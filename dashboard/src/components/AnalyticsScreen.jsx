import React, { useState, useEffect } from 'react';
import { ArrowLeft, User, Clock, TrendingUp, AlertCircle, Target, MessageSquare, Send } from 'lucide-react';

const AnalyticsScreen = ({ user, customer, session, onNavigate }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [customerReply, setCustomerReply] = useState('');
  const [generatingFollowup, setGeneratingFollowup] = useState(false);

  useEffect(() => {
    // Simulate loading analytics data
    setTimeout(() => {
      const mockAnalytics = {
        pitchScore: Math.floor(Math.random() * 40) + 60, // 60-100
        buyerIntent: Math.floor(Math.random() * 30) + 40, // 40-70%
        objections: [
          "Price is too high compared to competitors",
          "Need to discuss with decision maker",
          "Concerned about implementation timeline"
        ].slice(0, Math.floor(Math.random() * 3) + 1),
        mistakes: [
          {
            statement: "This product is the best in the market",
            comment: "Avoid absolute statements. Use 'one of the leading solutions' instead."
          },
          {
            statement: "You should definitely buy this today",
            comment: "Don't pressure customers. Ask about their timeline and needs instead."
          }
        ].slice(0, Math.floor(Math.random() * 2) + 1),
        insights: [
          "Customer showed interest in automation features",
          "Price sensitivity detected - consider offering payment plans",
          "Decision maker involvement needed for final approval",
          "Customer values ROI and measurable results"
        ].slice(0, Math.floor(Math.random() * 3) + 2),
        followupMessage: `Hi ${customer?.name}, thank you for taking the time to discuss our solution today. Based on our conversation, I believe our automation features align well with your needs. I'd be happy to schedule a demo focusing on ROI calculations. When would be a good time for you this week?`
      };
      setAnalytics(mockAnalytics);
      setLoading(false);
    }, 2000);
  }, [customer]);

  const generateFollowup = async () => {
    if (!customerReply.trim()) {
      alert('Please enter customer reply first');
      return;
    }

    setGeneratingFollowup(true);
    try {
      // Simulate API call to generate followup
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const newFollowup = `Thank you for your response! Based on your feedback: "${customerReply}", I recommend we schedule a focused session to address your specific concerns. I'll prepare a customized proposal that addresses your budget considerations. Would next Tuesday at 2 PM work for you?`;
      
      setAnalytics(prev => ({
        ...prev,
        followupMessage: newFollowup
      }));
    } catch (error) {
      alert('Failed to generate followup. Please try again.');
    } finally {
      setGeneratingFollowup(false);
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBg = (score) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Analyzing conversation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-4">
            <button
              onClick={() => onNavigate('dashboard')}
              className="mr-4 p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900">Sales Analytics</h1>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Session Overview */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center mb-4">
              <User className="h-6 w-6 text-blue-600 mr-2" />
              <h2 className="text-xl font-semibold text-gray-900">Session Overview</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-600">Customer</p>
                <p className="font-medium text-gray-900">{customer?.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Date & Time</p>
                <p className="font-medium text-gray-900">{formatDate(session?.date)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Duration</p>
                <div className="flex items-center">
                  <Clock className="h-4 w-4 text-gray-500 mr-1" />
                  <p className="font-medium text-gray-900">{formatDuration(session?.duration || 0)}</p>
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-600">Salesperson</p>
                <p className="font-medium text-gray-900">{user?.name}</p>
              </div>
            </div>
          </div>

          {/* Performance Scores */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Pitch Score</h3>
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
              <div className={`text-center p-4 rounded-lg ${getScoreBg(analytics.pitchScore)}`}>
                <div className={`text-4xl font-bold ${getScoreColor(analytics.pitchScore)}`}>
                  {analytics.pitchScore}
                </div>
                <p className="text-sm text-gray-600 mt-1">out of 100</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Buyer Intent</h3>
                <Target className="h-6 w-6 text-green-600" />
              </div>
              <div className="text-center p-4 rounded-lg bg-blue-50">
                <div className="text-4xl font-bold text-blue-600">
                  {analytics.buyerIntent}%
                </div>
                <p className="text-sm text-gray-600 mt-1">likelihood to purchase</p>
              </div>
            </div>
          </div>

          {/* Customer Objections */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center mb-4">
              <AlertCircle className="h-6 w-6 text-orange-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Customer Objections</h3>
            </div>
            <div className="space-y-3">
              {analytics.objections.map((objection, index) => (
                <div key={index} className="flex items-start">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-800 rounded-full flex items-center justify-center text-sm font-medium mr-3">
                    {index + 1}
                  </span>
                  <p className="text-gray-700">{objection}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Mistakes & Improvements */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center mb-4">
              <AlertCircle className="h-6 w-6 text-red-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Areas for Improvement</h3>
            </div>
            <div className="space-y-4">
              {analytics.mistakes.map((mistake, index) => (
                <div key={index} className="border-l-4 border-red-200 pl-4">
                  <div className="bg-red-50 p-3 rounded-md mb-2">
                    <p className="text-sm font-medium text-red-800">What you said:</p>
                    <p className="text-sm text-red-700">"{mistake.statement}"</p>
                  </div>
                  <div className="bg-green-50 p-3 rounded-md">
                    <p className="text-sm font-medium text-green-800">Recommendation:</p>
                    <p className="text-sm text-green-700">{mistake.comment}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actionable Insights */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center mb-4">
              <TrendingUp className="h-6 w-6 text-blue-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Actionable Insights</h3>
            </div>
            <div className="space-y-3">
              {analytics.insights.map((insight, index) => (
                <div key={index} className="flex items-start">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-sm font-medium mr-3">
                    {index + 1}
                  </span>
                  <p className="text-gray-700">{insight}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Follow-up Message */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center mb-4">
              <MessageSquare className="h-6 w-6 text-purple-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Follow-up Message</h3>
            </div>
            <div className="bg-gray-50 p-4 rounded-md mb-4">
              <p className="text-gray-700 whitespace-pre-wrap">{analytics.followupMessage}</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Customer Reply (for personalized follow-up)
                </label>
                <textarea
                  value={customerReply}
                  onChange={(e) => setCustomerReply(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows="3"
                  placeholder="Enter customer's response or concerns..."
                />
              </div>
              
              <button
                onClick={generateFollowup}
                disabled={generatingFollowup}
                className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {generatingFollowup ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Generate Follow-up Message
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsScreen;