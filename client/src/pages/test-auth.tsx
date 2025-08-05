import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TestAuth() {
  const [result, setResult] = useState<string>("");

  const testLogin = async () => {
    try {
      setResult("Testing login...");
      
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "admin",
          password: "TATAdmin@2025!"
        }),
        credentials: "include"
      });

      const data = await response.json();
      setResult(`Login response: ${JSON.stringify(data, null, 2)}`);
      
      // Now test auth check
      setTimeout(async () => {
        const authResponse = await fetch("/api/auth/me", {
          credentials: "include"
        });
        const authData = await authResponse.json();
        setResult(prev => prev + `\n\nAuth check: ${JSON.stringify(authData, null, 2)}`);
      }, 1000);
      
    } catch (error) {
      setResult(`Error: ${error}`);
    }
  };

  return (
    <div className="p-8">
      <Card>
        <CardHeader>
          <CardTitle>Authentication Test</CardTitle>
        </CardHeader>
        <CardContent>
          <Button onClick={testLogin} className="mb-4">
            Test Login
          </Button>
          <pre className="bg-gray-100 p-4 rounded text-sm max-h-96 overflow-auto">
            {result}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}