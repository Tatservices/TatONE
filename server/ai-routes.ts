import express, { type Request, type Response } from "express";

export function registerAIRoutes(app: express.Application) {
  // AI Copilot endpoint for natural language queries
  app.post("/api/ai/interpret", async (req: Request, res: Response) => {
    try {
      const { query, feedbackHistory = [], user = { role: 'user' } } = req.body;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: "Query is required" });
      }

      const q = query.toLowerCase();

      // Rule-based fast paths for common queries (high precision, low cost)
      if (/open.*tickets|tickets.*open|show.*open.*tickets|pending.*tickets/.test(q)) {
        return res.json({
          action: "View Open Tickets",
          path: "/tickets?status=open",
          explanation: "Showing all open service tickets",
          confidence: 0.85,
          alternatives: [
            { action: "Analytics Dashboard", path: "/analytics", explanation: "View ticket analytics and reports" },
            { action: "Create New Ticket", path: "/tickets?action=create", explanation: "Create a new service ticket" }
          ]
        });
      }

      if (/create.*enquiry|new.*enquiry|add.*enquiry/.test(q)) {
        return res.json({
          action: "Create Enquiry",
          path: "/enquiries?action=create",
          explanation: "Opening new client enquiry form",
          confidence: 0.90
        });
      }

      if (/cab|taxi|car.*rental|transport|book.*ride/.test(q)) {
        return res.json({
          action: "Car Rentals",
          path: "/enquiries",
          explanation: "Our car rental service is managed through client enquiries",
          confidence: 0.75,
          alternatives: [
            { action: "Active Clients", path: "/clients", explanation: "Manage existing client transportation requests" },
            { action: "Service Partners", path: "/partners", explanation: "View available transportation partners" }
          ]
        });
      }

      if (/billing|invoice|payment|financial/.test(q)) {
        const clientFocus = /client/.test(q);
        return res.json({
          action: clientFocus ? "Client Billing" : "Vendor Billing",
          path: clientFocus ? "/billing" : "/vendor-billing",
          explanation: `Managing ${clientFocus ? 'client' : 'vendor'} billing and payments`,
          confidence: 0.80,
          alternatives: [
            { action: "Client Billing", path: "/billing", explanation: "Client invoices and payments" },
            { action: "Vendor Billing", path: "/vendor-billing", explanation: "Vendor payments and approvals" },
            { action: "Analytics", path: "/analytics", explanation: "Financial reports and insights" }
          ]
        });
      }

      if (/admin|user.*management|manage.*users/.test(q)) {
        return res.json({
          action: "Admin Panel",
          path: "/admin",
          explanation: "User management and system administration",
          confidence: 0.85
        });
      }

      // Import OpenAI dynamically for fallback
      const { OpenAI } = await import('openai');
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an AI assistant for TAT Facility Management System. Return ONLY valid JSON without markdown formatting.

Available routes:
- /: Dashboard overview
- /enquiries: Client enquiries and car rentals  
- /partners: Service partners
- /clients: Active clients
- /tickets: Service tickets and SLA
- /billing: Client billing
- /vendor-billing: Vendor payments
- /analytics: Reports and insights
- /admin: User management

RESPOND ONLY WITH VALID JSON (no markdown, no code blocks):
{
  "action": "Action description",
  "path": "/route",
  "explanation": "Brief explanation",
  "confidence": 0.6,
  "alternatives": [{"action": "...", "path": "...", "explanation": "..."}]
}

User role: ${user.role}
Feedback history: ${JSON.stringify(feedbackHistory.slice(-3))}`
          },
          {
            role: "user",
            content: query
          }
        ],
        max_tokens: 250,
        temperature: 0.2
      });

      const response = completion.choices[0]?.message?.content?.trim();
      
      if (!response) {
        return res.json({
          explanation: "I couldn't process that request. Try the quick search instead.",
          action: null,
          path: null,
          confidence: 0.2
        });
      }

      try {
        // Aggressive JSON extraction and cleaning
        let cleanResponse = response;
        
        // Remove all markdown formatting
        cleanResponse = cleanResponse.replace(/```json/g, '').replace(/```/g, '');
        cleanResponse = cleanResponse.replace(/^json\s*/i, '');
        cleanResponse = cleanResponse.replace(/^["']|["']$/g, '');
        
        // Extract JSON object
        const jsonMatch = cleanResponse.match(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/);
        if (jsonMatch) {
          cleanResponse = jsonMatch[0];
        }
        
        // Parse and validate
        const parsed = JSON.parse(cleanResponse);
        
        // Ensure required fields
        const result = {
          action: parsed.action || "Navigate",
          path: parsed.path || null,
          explanation: parsed.explanation || "I'll help you navigate to the right place.",
          confidence: Math.max(0.1, Math.min(1.0, parsed.confidence || 0.6)),
          alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives.slice(0, 3) : []
        };
        
        res.json(result);
      } catch (error) {
        console.log('AI parsing failed, using fallback response for:', query);
        // Smart fallback based on query content
        if (/dashboard|home|overview/.test(q)) {
          return res.json({
            action: "Dashboard",
            path: "/",
            explanation: "Taking you to the main dashboard",
            confidence: 0.7
          });
        }
        
        res.json({
          explanation: "I'm not sure about that request. Try using the quick search above.",
          action: null,
          path: null,
          confidence: 0.3
        });
      }

    } catch (error: any) {
      console.error('AI interpretation error:', error);
      res.status(500).json({ 
        error: "AI service temporarily unavailable",
        explanation: "I'm having trouble processing that request right now. Try using the quick search instead."
      });
    }
  });
}