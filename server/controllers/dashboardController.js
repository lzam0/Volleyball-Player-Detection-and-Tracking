const { getDashboardStats } = require('../service/dashboardService');

const dashboardStats = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const stats = await getDashboardStats(userId);
    res.json(stats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch dashboard stats.' });
  }
};

module.exports = { dashboardStats };
