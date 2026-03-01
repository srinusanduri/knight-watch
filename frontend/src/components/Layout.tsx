import { Outlet, Link } from 'react-router-dom'

export default function Layout() {
  return (
    <div className="min-h-screen bg-gray-900 text-gray-100">
      <header className="border-b border-gray-700 bg-gray-800">
        <div className="px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <span className="text-2xl">&#9822;</span>
            <h1 className="text-xl font-bold tracking-tight text-white">Knight Watch</h1>
          </Link>
          <nav className="flex items-center gap-4 text-sm text-gray-400">
            <Link to="/" className="hover:text-white transition-colors">Dashboard</Link>
          </nav>
        </div>
      </header>
      <main className="px-6 py-6">
        <Outlet />
      </main>
    </div>
  )
}
