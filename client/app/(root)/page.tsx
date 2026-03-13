
import { Label, Pie, PieChart } from "recharts"

const Dashboard = async () => {

  return(
    <div className="dashboard-container">

      <div className="dashboard-usage">
        {/* Use pie chart component with text in the middle from shadcn */}
        {/* This should be the usage of how much storage has been used by user */}
        <div className="usage-chart">
          Chart Placeholder
        </div>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <h3 className="h3 xl:h2 text-light-100">Stats Card</h3>
          {/* Hard coded value - replace with actual data fetching */}
          <h3 className="stat-title">Total Files Uploaded</h3>
          <p className="stat-value">42</p>
        </div>

        {/* Hard coded value - replace with actual data fetching */}
        <div className="stat-card">
          <h3 className="stat-title">Total Detections Made</h3>
          <p className="stat-value">128</p> 
        </div>

        <div className="stat-card">
          <h3 className="stat-title">Most Used Detection Model</h3>
          <p className="stat-value">YOLO11 Nano</p> 
        </div>
      </div>


      <section className="dashboard-recent-uploads">
        <h2 className="h3 xl:h2 text-light-100">Recent files uploaded</h2>
        {/* Content for recent uploads   */}

        <p>Check out your recently uploaded files here. <a href="/recent-uploads" className="text-blue-500 hover:underline">View all recent uploads</a></p>
      </section>

      <section className="dashboard-recent-uploads">
        <h2 className="h3 xl:h2 text-light-100">Data Driven Insights</h2>
        {/* Data Driven Insights   */}

        <p>Explore data-driven insights about your file uploads and detections. <a href="/insights" className="text-blue-500 hover:underline">View insights</a></p>
      </section>
    </div>
  )
}

export default Dashboard;