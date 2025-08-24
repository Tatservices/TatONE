import { useState } from 'react';
import { useAuth } from '@/components/auth/SimpleAuthProvider';
import logoPath from '@assets/jpg-01_1754366846628.jpg';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  const handleAuth = async () => {
    if (!username || !password) {
      setStatus('Please enter both username and password');
      return;
    }

    setIsLoading(true);
    setStatus('Authenticating...');
    
    try {
      await login(username, password);
      setStatus('Login successful! Redirecting...');
    } catch (error: any) {
      setStatus(`Login failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAuth();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-blue-50 to-blue-100">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4">
        {/* Company Logo and Header */}
        <div className="text-center mb-8">
          <div className="mb-4">
            <img 
              src={logoPath} 
              alt="TAT Services Logo" 
              className="w-20 h-20 mx-auto rounded-full shadow-lg object-cover"
            />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            TAT IFM Services Pvt Ltd
          </h1>
          <p className="text-sm text-gray-600 mb-1">Integrated Facility Management</p>
          <div className="w-16 h-1 bg-gradient-to-r from-blue-500 to-blue-700 mx-auto rounded-full"></div>
        </div>

        {/* Login Form */}
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              placeholder="Enter your username"
              disabled={isLoading}
              data-testid="input-username"
            />
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              placeholder="Enter your password"
              disabled={isLoading}
              data-testid="input-password"
            />
          </div>
          
          <button
            onClick={handleAuth}
            disabled={isLoading}
            className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all duration-200 ${
              isLoading 
                ? 'bg-gray-400 cursor-not-allowed' 
                : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transform hover:scale-[1.02] active:scale-[0.98]'
            }`}
            data-testid="button-login"
          >
            {isLoading ? (
              <div className="flex items-center justify-center">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Logging in...
              </div>
            ) : (
              'Login'
            )}
          </button>
        </div>
        
        {/* Status Message */}
        {status && (
          <div className={`mt-4 p-3 rounded-lg text-sm ${
            status.includes('successful') 
              ? 'bg-green-50 text-green-700 border border-green-200' 
              : status.includes('failed')
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-blue-50 text-blue-700 border border-blue-200'
          }`} data-testid="text-status">
            {status}
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-xs text-gray-500">
            Powered by TAT Services | Secure Access Portal
          </p>
        </div>
      </div>
    </div>
  );
}