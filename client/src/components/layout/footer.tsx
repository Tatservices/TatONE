export default function Footer() {
  const buildInfo = {
    version: "2025-08-27_09:45",
    environment: process.env.NODE_ENV || "development",
    commit: "TatGO-CarRental-v1.0"
  };

  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="text-center">
          <p className="text-sm text-gray-600">
            © 2025 All Rights Reserved by{' '}
            <span className="tat-company-name text-sm">
              TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED
            </span>
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Where Excellence Meets Reliability
          </p>
          <div className="mt-2 text-xs text-gray-400 space-x-2" data-testid="build-info">
            <span>Build: {buildInfo.version}</span>
            <span>•</span>
            <span>Env: {buildInfo.environment}</span>
            <span>•</span>
            <span>{buildInfo.commit}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}