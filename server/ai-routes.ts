import express, { type Request, type Response } from "express";

export function registerAIRoutes(app: express.Application) {
  // AI Copilot endpoint for natural language queries
  app.post("/api/ai/interpret", async (req: Request, res: Response) => {
    try {
      const { query, feedbackHistory = [] } = req.body;
      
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
- Client Enquiries: /enquiries (manage new client requests, including car rentals)
- Service Partners: /partners (manage vendor/partner relationships)
- Active Clients: /clients (manage existing clients)
- Service Tickets: /tickets (track service requests and SLA)
- Client Billing: /billing (client invoicing and payments)
- Vendor Billing: /vendor-billing (vendor payments)
- Analytics: /analytics (reports and insights)
- Admin: /admin (user management)

System capabilities include:
- Car rental booking and management
- Facility management services
- Client relationship management
- Service ticket tracking
- Billing and payments
- Analytics and reporting

When users request features not directly available, suggest the closest relevant module. For example:
- "cab/taxi booking" → suggest car rental in Client Enquiries
- "staff management" → suggest Admin for user management
- "reports" → suggest Analytics

Respond with JSON containing:
- action: Human-readable action description
- path: Route to navigate to
- explanation: Brief explanation of what you'll do
- searchTerm: (optional) If applicable, search term to pre-fill

Always provide a helpful action, even if suggesting the closest alternative.

IMPORTANT: Respond with JSON containing:
- action: Human-readable action description
- path: Route to navigate to  
- explanation: Brief explanation of what you'll do
- confidence: Number between 0-1 indicating how confident you are
- alternatives: (optional) Array of alternative suggestions if confidence < 0.7

If confidence < 0.7, provide 2-3 alternative suggestions to help the user.`
          },
          {
            role: "system", 
            content: `User feedback history (learn from this): ${JSON.stringify(feedbackHistory)}`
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
        // Clean up response - remove all markdown formatting and quotes
        let cleanResponse = response.trim();
        
        // Remove markdown code blocks
        cleanResponse = cleanResponse.replace(/```json\s*/g, '').replace(/```\s*$/g, '');
        cleanResponse = cleanResponse.replace(/```\s*/g, '');
        
        // Remove leading/trailing quotes
        cleanResponse = cleanResponse.replace(/^["']/, '').replace(/["']$/, '');
        
        // Remove "json" prefix if present
        cleanResponse = cleanResponse.replace(/^json\s*/, '');
        
        // Try to find JSON in the response
        const jsonMatch = cleanResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          cleanResponse = jsonMatch[0];
        }
        
        const parsed = JSON.parse(cleanResponse);
        
        // Ensure we have the required structure
        if (parsed && typeof parsed === 'object') {
          res.json({
            action: parsed.action || "Navigate",
            path: parsed.path || null,
            explanation: parsed.explanation || cleanResponse,
            confidence: parsed.confidence || 0.8,
            alternatives: parsed.alternatives || []
          });
        } else {
          throw new Error('Invalid JSON structure');
        }
      } catch (error) {
        console.log('JSON parsing failed for response:', response);
        // Fallback to simple text response
        const cleanText = response
          .replace(/```json\s*/g, '')
          .replace(/```\s*/g, '')
          .replace(/^["']/, '')
          .replace(/["']$/, '')
          .replace(/^json\s*/, '');
          
        res.json({
          explanation: cleanText || "I'm having trouble processing that request.",
          action: null,
          path: null,
          confidence: 0.5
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