import { getDashboardStats } from "../service/dashboardService";

export const dashboardStats = async (req, res) => {
    try {
        const stats = await getDashboardStats();
        res.json(stats);

    } catch (err) {
        // Error Message
        console.error(err);
        res.status(500).json({ error: "Failed to fetch dashboard stats." });
    }
}