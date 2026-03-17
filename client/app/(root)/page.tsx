
import { Label, Pie, PieChart } from "recharts"
import { useState } from "react"

const Dashboard = async () => {
  const [files, setFiles] = useState<any[]>([]);

  return (
    <div className="dashboard-container">

      <div className="dashboard-usage">
        {/* Use pie chart component with text in the middle from shadcn */}
        {/* This should be the usage of how much storage has been used by user */}
        <div className="usage-chart">
          Chart Placeholder

          <h3 className="stat-title">Total Storage Used</h3>
          <p className="stat-value">1.2 GB</p>

          <h3 className="stat-title">Uploaded Files</h3>
          <p className="stat-value">0.8GB - 66%</p>

          <h3 className="stat-title">Generated Files</h3>
          <p className="stat-value">0.4GB - 33%</p>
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
          <h3 className="stat-title">Most Used Detection Model</h3>
          <p className="stat-value">YOLO11 Nano</p>
        </div>

        {/* Hard coded value = replace with acutal data fetching */}
        <div className="stat-card">
          <h3 className="stat-title">Total Storage Used</h3>
          <p className="stat-value">1.2 GB</p>
        </div>
      </div>


      <section className="dashboard-recent-uploads">
        <h2 className="h3 xl:h2 text-light-100">Recent files uploaded</h2>
        {/* Content for recent uploads   */}
        {/* Put this on the right side of the page */}
        {/* Show the 5 most recent uploaded vidoes from user */}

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