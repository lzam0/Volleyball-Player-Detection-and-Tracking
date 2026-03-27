"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts"

interface DashboardStats {
  storageUploads: number
  storageGenerated: number
  totalStorage: number
  totalFiles: number
  totalAnalyses: number
  mostUsedModel: string | null
  modelUsage: { model: string; count: number }[]
  uploadsOverTime: { week: string; count: number }[]
  recentUploads: {
    id: number
    original_name: string
    title: string | null
    size: number
    mime_type: string
    uploaded_at: string
  }[]
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B"
  const k = 1024
  const sizes = ["B", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

const STORAGE_COLORS = ["#0031ff", "#a78bfa"]
const MODEL_COLOR = "#4f46e5"

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/dashboard/stats`, {
          credentials: "include",
        })
        if (!res.ok) throw new Error("Failed to load dashboard data")
        const data = await res.json()
        setStats(data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-light-200 animate-pulse">Loading dashboard...</p>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-red-400">{error ?? "Something went wrong."}</p>
      </div>
    )
  }

  const storageChartData = [
    { name: "Uploaded", value: stats.storageUploads },
    { name: "Generated", value: stats.storageGenerated },
  ]

  const hasStorage = stats.totalStorage > 0
  const hasModels = stats.modelUsage.length > 0
  const hasUploadsOverTime = stats.uploadsOverTime.length > 0

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 xl:gap-8">

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Files", value: stats.totalFiles },
          { label: "Analyses Run", value: stats.totalAnalyses },
          { label: "Total Storage", value: formatBytes(stats.totalStorage) },
          { label: "Top Model", value: stats.mostUsedModel ?? "—" },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-[20px] bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-light-200 uppercase tracking-wide">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-light-100 truncate">{value}</p>
          </div>
        ))}
      </div>

      {/* Storage + Model usage row */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

        {/* Storage donut */}
        <div className="rounded-[20px] bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-light-100">Storage Breakdown</h2>
          {hasStorage ? (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie
                    data={storageChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    dataKey="value"
                    strokeWidth={2}
                  >
                    {storageChartData.map((_, i) => (
                      <Cell key={i} fill={STORAGE_COLORS[i]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatBytes(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-3">
                {storageChartData.map((entry, i) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-sm"
                      style={{ backgroundColor: STORAGE_COLORS[i] }}
                    />
                    <span className="text-sm text-light-200">{entry.name}</span>
                    <span className="ml-auto text-sm font-medium text-light-100">
                      {formatBytes(entry.value)}
                    </span>
                  </div>
                ))}
                <div className="mt-1 border-t pt-2 text-sm font-semibold text-light-100">
                  Total: {formatBytes(stats.totalStorage)}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-light-200">No storage data yet.</p>
          )}
        </div>

        {/* Model usage bar chart */}
        <div className="rounded-[20px] bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-light-100">Model Usage</h2>
          {hasModels ? (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={stats.modelUsage} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="model" width={90} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Analyses" fill={MODEL_COLOR} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-light-200">No analyses run yet.</p>
          )}
        </div>
      </div>

      {/* Uploads over time */}
      <div className="rounded-[20px] bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-light-100">Uploads Over Time</h2>
        {hasUploadsOverTime ? (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={stats.uploadsOverTime} margin={{ left: 0, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" name="Uploads" fill={MODEL_COLOR} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-sm text-light-200">No uploads in the past 8 weeks.</p>
        )}
      </div>

      {/* Recent uploads */}
      <div className="rounded-[20px] bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-light-100">Recent Uploads</h2>
          <Link href="/media" className="text-sm text-indigo-500 hover:underline">
            View all
          </Link>
        </div>
        {stats.recentUploads.length > 0 ? (
          <ul className="divide-y divide-gray-100">
            {stats.recentUploads.map((file) => (
              <li key={file.id} className="flex items-center justify-between py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-light-100">
                    {file.title ?? file.original_name}
                  </p>
                  <p className="text-xs text-light-200">{formatDate(file.uploaded_at)}</p>
                </div>
                <span className="ml-4 shrink-0 text-xs text-light-200">
                  {formatBytes(file.size)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-light-200">No files uploaded yet.</p>
        )}
      </div>

    </div>
  )
}

export default Dashboard
