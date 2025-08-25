import express, { type Request, type Response } from "express";

export function registerAIRoutes(app: express.Application) {
  // AI Copilot endpoint for natural language queries
  app.post("/api/ai/interpret", async (req: Request, res: Response) => {
    try {
      const { query } = req.body;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: "Query is required" });
      }

      // Import OpenAI dynamically to avoid startup issues
      const { OpenAI } = await import('openai');
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an AI assistant for TAT Facility Management System. Your job is to interpret natural language queries and map them to specific actions and routes in the system.

Available modules and their routes:
- Dashboard: / (main overview)
- Client Enquiries: /enquiries (manage new client requests)
- Service Partners: /partners (manage vendor/partner relationships)
- Active Clients: /clients (manage existing clients)
- Service Tickets: /tickets (track service requests and SLA)
- Client Billing: /billing (client invoicing and payments)
- Vendor Billing: /vendor-billing (vendor payments)
- Analytics: /analytics (reports and insights)
- Admin: /admin (user management)

Common query patterns:
- "Show me [something]" → Navigate to relevant module
- "Create [something]" → Navigate to creation form
- "Find [entity]" → Navigate with search suggestion
- "How many [metric]" → Navigate to analytics/dashboard

Respond with JSON containing:
- action: Human-readable action description
- path: Route to navigate to
- explanation: Brief explanation of what you'll do
- searchTerm: (optional) If applicable, search term to pre-fill

Be concise and always provide a helpful action.`
          },
          {
            role: "user",
            content: query
          }
        ],
        max_tokens: 200,
        temperature: 0.3
      });

      const response = completion.choices[0]?.message?.content;
      
      if (!response) {
        return res.json({
          explanation: "I couldn't process that request. Try asking about tickets, clients, or enquiries.",
          action: null,
          path: null
        });
      }

      try {
        // Clean up response - remove markdown formatting if present
        let cleanResponse = response.trim();
        if (cleanResponse.startsWith('```json')) {
          cleanResponse = cleanResponse.replace(/```json\s*/, '').replace(/```\s*$/, '');
        }
        if (cleanResponse.startsWith('```')) {
          cleanResponse = cleanResponse.replace(/```\s*/, '').replace(/```\s*$/, '');
        }
        
        const parsed = JSON.parse(cleanResponse);
        res.json(parsed);
      } catch {
        // Fallback to simple text response
        res.json({
          explanation: response.replace(/```json\s*/, '').replace(/```\s*$/, ''),
          action: null,
          path: null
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