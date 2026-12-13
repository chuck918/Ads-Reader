import { Link } from 'react-router-dom'

// Accounts and passwords are managed by administrators: the backend has no
// self-service sign-up or password-reset endpoints.
export default function AccountHelp({ title, children }) {
  return (
    <div className="flex justify-center items-center h-screen bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-lg w-[400px] max-w-[90%] text-center">
        <span className="material-symbols-outlined text-5xl text-primary" aria-hidden="true">
          admin_panel_settings
        </span>
        <h2 className="text-gray-800 text-2xl mt-2 mb-4">{title}</h2>
        <div className="text-gray-600 text-sm space-y-3">{children}</div>
        <p className="mt-6 text-sm">
          <Link to="/login" className="text-blue-600 no-underline font-medium hover:underline">
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  )
}
