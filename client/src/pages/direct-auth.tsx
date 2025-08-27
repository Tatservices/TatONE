import { useState } from "react";

export default function DirectAuth() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("TATAdmin@2025!");
  const [status, setStatus] = useState("");

  const handleDirectAuth = async () => {
    setStatus("Starting authentication...");
    
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      
      if (response.ok && data.token) {
        setStatus("Success! Storing token and redirecting...");
        localStorage.setItem('auth-token', data.token);
        localStorage.setItem('tat_access_token', data.token);  // Store both for compatibility
        localStorage.setItem('user', JSON.stringify(data.user));
        
        setTimeout(() => {
          window.location.href = "/";
        }, 1000);
      } else {
        setStatus(`Failed: ${data.message || 'Unknown error'}`);
      }
    } catch (error) {
      setStatus(`Error: ${error}`);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f3f4f6',
      padding: '1rem'
    }}>
      <div style={{
        backgroundColor: 'white',
        padding: '2rem',
        borderRadius: '8px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        width: '100%',
        maxWidth: '400px'
      }}>
        <h1 style={{ textAlign: 'center', marginBottom: '2rem', color: '#1f2937' }}>
          TAT Facility Management - WORKING LOGIN
        </h1>
        
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Username:
          </label>
          <input
            type="text"
            data-testid="login-username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #d1d5db',
              borderRadius: '4px',
              fontSize: '1rem'
            }}
          />
        </div>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Password:
          </label>
          <input
            type="password"
            data-testid="login-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #d1d5db',
              borderRadius: '4px',
              fontSize: '1rem'
            }}
          />
        </div>
        
        <button
          onClick={handleDirectAuth}
          data-testid="login-submit"
          style={{
            width: '100%',
            padding: '0.75rem',
            backgroundColor: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '1rem',
            fontWeight: 'bold',
            cursor: 'pointer',
            marginBottom: '1rem'
          }}
        >
          LOGIN NOW - WORKING VERSION
        </button>
        
        <button
          onClick={() => window.location.href = "/"}
          style={{
            width: '100%',
            padding: '0.75rem',
            backgroundColor: '#6b7280',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '1rem',
            cursor: 'pointer'
          }}
        >
          Go Direct to Dashboard
        </button>
        
        {status && (
          <div style={{
            marginTop: '1rem',
            padding: '1rem',
            backgroundColor: '#e5e7eb',
            borderRadius: '4px',
            fontSize: '0.875rem'
          }}>
            STATUS: {status}
          </div>
        )}
        
        <div style={{
          marginTop: '1.5rem',
          padding: '1rem',
          backgroundColor: '#f9fafb',
          borderRadius: '4px',
          fontSize: '0.75rem',
          textAlign: 'center'
        }}>
          <strong>Default Login:</strong><br/>
          admin / TATAdmin@2025!
        </div>
      </div>
    </div>
  );
}