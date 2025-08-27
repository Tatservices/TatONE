import express, { type Request, type Response } from "express";
import { interpret } from './ai/interpret';
import { execute, generatePreview, getAuditTrail } from './ai/execute';
import { Intent } from './ai/intents';

// Process Learning Response Generator
function generateProcessGuidance(query: string, user: any) {
  const q = query.toLowerCase();
  
  // Booking Workflow Process
  if (/booking.*workflow|complete.*booking|booking.*process|step.*step.*booking/.test(q)) {
    return {
      action: "Booking Workflow Guide",
      path: "/car-rentals",
      explanation: "📚 **Complete Booking Workflow - Step by Step Guide**\n\n" +
        "**Step 1: Enquiry Receipt** 📝\n" +
        "• Client enquiry comes through web form, phone, or email\n" +
        "• System auto-generates enquiry ID and timestamps\n" +
        "• Details captured: pickup/drop locations, date/time, vehicle type, special requirements\n\n" +
        
        "**Step 2: Enquiry Processing** 🎯\n" +
        "• Review client requirements and route feasibility\n" +
        "• Quote generation based on distance, time, and vehicle type\n" +
        "• Send quote to client via email/WhatsApp\n" +
        "• Status: 'quoted' → 'confirmed' when client accepts\n\n" +
        
        "**Step 3: Booking Creation** ✅\n" +
        "• Convert confirmed enquiry into active booking\n" +
        "• Auto-assignment of booking ID\n" +
        "• System triggers vendor allocation workflow\n\n" +
        
        "**Step 4: Vendor Assignment** 🚐\n" +
        "• System searches available vendors by location/vehicle type\n" +
        "• Manual assignment or auto-assignment based on rules\n" +
        "• Vendor receives booking notification with client details\n" +
        "• Vendor confirms availability and assigns driver\n\n" +
        
        "**Step 5: Driver & Vehicle Assignment** 👨‍✈️\n" +
        "• Vendor assigns specific driver and vehicle\n" +
        "• Driver details sent to client: name, mobile, license, vehicle details\n" +
        "• Driver receives trip sheet with pickup/drop instructions\n\n" +
        
        "**Step 6: Trip Execution** 🛣️\n" +
        "• Driver arrives at pickup location\n" +
        "• Trip start logged with odometer reading\n" +
        "• Real-time tracking (if enabled)\n" +
        "• Trip completion with final odometer reading\n" +
        "• Customer feedback collection\n\n" +
        
        "**Step 7: Billing & Invoice** 💰\n" +
        "• AI-powered cost calculation based on actual KMs/hours\n" +
        "• Invoice generation with GST\n" +
        "• Payment tracking and reconciliation\n" +
        "• Vendor payment processing\n\n" +
        
        "**🔄 Continuous Monitoring:**\n" +
        "• SLA tracking at each step\n" +
        "• Automated alerts for delays\n" +
        "• Customer satisfaction scores\n" +
        "• Performance analytics\n\n" +
        
        "Click the button above to see this workflow in action! 🚀",
      confidence: 0.95,
      alternatives: [
        { action: "View Active Bookings", path: "/car-rentals", explanation: "See current booking statuses" },
        { action: "SLA Dashboard", path: "/analytics", explanation: "Monitor booking SLA performance" }
      ]
    };
  }
  
  // SLA Management Process
  if (/sla.*management|sla.*monitoring|sla.*process|track.*sla/.test(q)) {
    return {
      action: "SLA Management Guide",
      path: "/tickets",
      explanation: "⏰ **SLA Management - Complete Process Guide**\n\n" +
        "**Understanding SLA Levels:**\n" +
        "• 🟢 **On Track**: Within 80% of SLA time\n" +
        "• 🟡 **At Risk**: 80-95% of SLA time used\n" +
        "• 🔴 **Critical**: 95-100% of SLA time used\n" +
        "• 🚨 **Breached**: SLA time exceeded\n\n" +
        
        "**Step 1: SLA Definition** 📋\n" +
        "• Service tickets: 24 hours for standard, 4 hours for urgent\n" +
        "• Bookings: 2 hours for vendor assignment, 1 hour for driver assignment\n" +
        "• Billing: 48 hours for invoice generation\n" +
        "• Customer queries: 2 hours for first response\n\n" +
        
        "**Step 2: Real-time Monitoring** 📊\n" +
        "• System calculates remaining time for each task\n" +
        "• Color-coded status indicators across all modules\n" +
        "• Dashboard shows SLA performance metrics\n" +
        "• Automatic escalation triggers\n\n" +
        
        "**Step 3: Proactive Alerts** 🚨\n" +
        "• Email notifications at 80% SLA threshold\n" +
        "• WhatsApp alerts for critical items (95%)\n" +
        "• Manager escalation for breached SLAs\n" +
        "• Daily SLA summary reports\n\n" +
        
        "**Step 4: Breach Management** 🔧\n" +
        "• Automatic breach logging with timestamp\n" +
        "• Root cause analysis prompts\n" +
        "• Corrective action tracking\n" +
        "• Customer communication templates\n\n" +
        
        "**Step 5: Performance Analytics** 📈\n" +
        "• SLA compliance rates by service type\n" +
        "• Team performance comparisons\n" +
        "• Trend analysis and improvement opportunities\n" +
        "• Custom SLA reports\n\n" +
        
        "**Best Practices:**\n" +
        "✅ Check SLA dashboard twice daily\n" +
        "✅ Prioritize 'At Risk' items first\n" +
        "✅ Communicate proactively with clients\n" +
        "✅ Document all breach reasons\n" +
        "✅ Review and optimize SLA targets monthly\n\n" +
        
        "Ready to master SLA management? 🎯",
      confidence: 0.92,
      alternatives: [
        { action: "SLA Dashboard", path: "/analytics", explanation: "View current SLA performance" },
        { action: "Service Tickets", path: "/tickets", explanation: "Manage active service tickets" }
      ]
    };
  }
  
  // Service Ticket Process
  if (/ticket.*process|service.*ticket|ticket.*lifecycle/.test(q)) {
    return {
      action: "Service Ticket Process Guide",
      path: "/tickets",
      explanation: "🎫 **Service Ticket Lifecycle - Complete Guide**\n\n" +
        "**Step 1: Ticket Creation** 📝\n" +
        "• Customer reports issue via phone, email, or portal\n" +
        "• System auto-generates unique ticket ID\n" +
        "• Priority assignment: Low, Medium, High, Critical\n" +
        "• SLA timer starts based on priority level\n\n" +
        
        "**Step 2: Initial Assessment** 🔍\n" +
        "• Technical team reviews issue description\n" +
        "• Categorization: Technical, Billing, Service, Complaint\n" +
        "• Resource requirement assessment\n" +
        "• Preliminary resolution estimate\n\n" +
        
        "**Step 3: Partner Assignment** 🤝\n" +
        "• System suggests best-fit service partners\n" +
        "• Consider: location, expertise, availability, ratings\n" +
        "• Partner notification with ticket details\n" +
        "• Partner acceptance and timeline commitment\n\n" +
        
        "**Step 4: Work Execution** ⚡\n" +
        "• Partner dispatches technician to site\n" +
        "• Real-time status updates in system\n" +
        "• Progress photos and work documentation\n" +
        "• Customer interaction and feedback\n\n" +
        
        "**Step 5: Quality Check** ✅\n" +
        "• Partner marks ticket as 'Resolved'\n" +
        "• Customer satisfaction survey sent\n" +
        "• Internal quality review process\n" +
        "• Documentation and closure verification\n\n" +
        
        "**Step 6: Billing & Closure** 💰\n" +
        "• Partner submits work completion invoice\n" +
        "• Internal approval workflow\n" +
        "• Client billing (if chargeable)\n" +
        "• Final ticket closure and archiving\n\n" +
        
        "**SLA Monitoring Throughout:**\n" +
        "• ⏱️ Response time tracking\n" +
        "• 🎯 Resolution time monitoring\n" +
        "• 📊 Quality score measurement\n" +
        "• 🚨 Escalation triggers\n\n" +
        
        "**Key Performance Indicators:**\n" +
        "• First Call Resolution Rate: >80%\n" +
        "• Customer Satisfaction: >4.5/5\n" +
        "• SLA Compliance: >95%\n" +
        "• Average Resolution Time: <24 hours\n\n" +
        
        "Master the art of service excellence! 🌟",
      confidence: 0.94,
      alternatives: [
        { action: "Create New Ticket", path: "/tickets?action=create", explanation: "Start the process with a new ticket" },
        { action: "View Partner Performance", path: "/partners", explanation: "Check service partner ratings" }
      ]
    };
  }
  
  // New Enquiry Process  
  if (/new.*enquiry|enquiry.*process|handle.*enquiry/.test(q)) {
    return {
      action: "Enquiry Processing Guide",
      path: "/enquiries", 
      explanation: "📞 **New Enquiry Processing - Step-by-Step Guide**\n\n" +
        "**Step 1: Enquiry Reception** 📨\n" +
        "• Enquiry received via website, phone, email, or walk-in\n" +
        "• Immediate auto-acknowledgment to client\n" +
        "• System assigns unique enquiry ID\n" +
        "• Basic client information capture\n\n" +
        
        "**Step 2: Requirement Analysis** 🔍\n" +
        "• Service type identification (Transport, Facility Management, etc.)\n" +
        "• Detailed requirement gathering\n" +
        "• Location and timeline confirmation\n" +
        "• Special requirements and constraints\n\n" +
        
        "**Step 3: Feasibility Assessment** ⚖️\n" +
        "• Resource availability check\n" +
        "• Partner network capability review\n" +
        "• Cost estimation and pricing\n" +
        "• Service level agreement definition\n\n" +
        
        "**Step 4: Quote Preparation** 💼\n" +
        "• Detailed cost breakdown\n" +
        "• Service scope and deliverables\n" +
        "• Timeline and milestone definitions\n" +
        "• Terms and conditions\n\n" +
        
        "**Step 5: Client Communication** 📧\n" +
        "• Professional quote presentation\n" +
        "• Clarification of any queries\n" +
        "• Negotiation and final pricing\n" +
        "• Service agreement finalization\n\n" +
        
        "**Step 6: Conversion to Booking** ✅\n" +
        "• Quote acceptance confirmation\n" +
        "• Active client onboarding\n" +
        "• Service delivery planning\n" +
        "• Booking/project initiation\n\n" +
        
        "**Follow-up Protocol:**\n" +
        "• 📞 24 hours: Initial follow-up call\n" +
        "• 📧 72 hours: Email reminder with quote\n" +
        "• 📱 1 week: WhatsApp check-in\n" +
        "• 📊 2 weeks: Mark as 'Lost' or continue nurturing\n\n" +
        
        "**Success Metrics:**\n" +
        "• Response Time: <2 hours\n" +
        "• Quote Turnaround: <24 hours\n" +
        "• Conversion Rate: >25%\n" +
        "• Customer Satisfaction: >4.0/5\n\n" +
        
        "Transform enquiries into successful partnerships! 🤝",
      confidence: 0.91,
      alternatives: [
        { action: "View Recent Enquiries", path: "/enquiries", explanation: "Check latest enquiry status" },
        { action: "Client Conversion Analytics", path: "/analytics", explanation: "Analyze conversion performance" }
      ]
    };
  }
  
  return null;
}

// TAT Business Context for AI
const TAT_BUSINESS_CONTEXT = {
  company: {
    name: "TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED",
    brand: "TatONE",
    tagline: "Operations · Network · Excellence",
    website: "www.tatservices.in",
    email: "tatifmservices@gmail.com",
    address: "#25, 1st Floor, 100ft Ring Road, Hoskerehalli, Banashankari 3rd Stage, Bangalore 560085, Karnataka",
    cin: "U79110KA2025PTC201464",
    gst: "29AALCT8092M1ZB",
    pan: "AALCT8092M"
  },
  mission: "To provide integrated facility management solutions that enhance operational efficiency, build sustainable networks, and deliver excellence across all service verticals.",
  services: {
    core: [
      "Integrated Facility Management",
      "Corporate Transportation Services", 
      "Security Services",
      "Housekeeping & Maintenance",
      "Catering Services",
      "Technology Solutions"
    ],
    transportation: {
      description: "Comprehensive corporate transportation solutions under TatGO brand",
      types: ["Employee Transportation", "Executive Cars", "Event Transportation", "Outstation Travel"],
      coverage: "Pan-India presence with local expertise"
    },
    facilities: {
      description: "End-to-end facility management services for corporate clients",
      specialties: ["Multi-site management", "Vendor coordination", "SLA compliance", "Cost optimization"]
    }
  },
  industries: ["IT & Software", "Banking & Finance", "Healthcare", "Manufacturing", "Education", "Government"],
  competitive_advantages: [
    "Technology-driven operations with real-time tracking",
    "Integrated service delivery model",
    "Strong vendor network across India", 
    "24/7 customer support and SLA monitoring",
    "Transparent billing and cost management"
  ]
};

// App-specific terminology database for context-aware AI
const APP_TERMINOLOGY = {
  // Main Navigation Items
  navigation: [
    { term: "dashboard", path: "/", keywords: ["dashboard", "home", "overview", "main"] },
    { term: "client enquiries", path: "/enquiries", keywords: ["enquiry", "enquiries", "client enquiry", "client enquiries", "leads", "prospects", "new clients"] },
    { term: "service partners", path: "/partners", keywords: ["partners", "vendors", "service partners", "vendor management", "partner management"] },
    { term: "active clients", path: "/clients", keywords: ["clients", "active clients", "client management", "client list"] },
    { term: "service tickets", path: "/service-tickets", keywords: ["tickets", "service tickets", "sla", "service requests", "support tickets"] },
    { term: "tatgo services", path: "/car-rentals", keywords: ["car rental", "car rentals", "bookings", "transportation", "tatgo", "cab", "taxi", "tatgo services"] },
    { term: "client billing", path: "/billing", keywords: ["billing", "client billing", "invoices", "client invoices", "payments"] },
    { term: "vendor billing", path: "/vendor-billing", keywords: ["vendor billing", "vendor payments", "vendor invoices", "partner billing"] },
    { term: "analytics", path: "/analytics", keywords: ["analytics", "reports", "dashboard analytics", "insights", "metrics"] },
    { term: "admin", path: "/admin", keywords: ["admin", "administration", "user management", "admin panel"] }
  ],
  
  // Common Field Names
  fields: [
    { term: "company name", keywords: ["company", "company name", "organization", "firm"] },
    { term: "contact person", keywords: ["contact person", "contact", "representative", "poc", "point of contact"] },
    { term: "phone", keywords: ["phone", "mobile", "phone number", "contact number", "mobile number"] },
    { term: "email", keywords: ["email", "email address", "mail", "email id"] },
    { term: "address", keywords: ["address", "location", "office address", "business address"] },
    { term: "gst number", keywords: ["gst", "gst number", "tax number", "registration number"] },
    { term: "driver", keywords: ["driver", "driver name", "driver details", "driver information", "chauffeur"] },
    { term: "vehicle", keywords: ["vehicle", "car", "cab", "vehicle details", "vehicle registration"] },
    { term: "booking id", keywords: ["booking id", "booking number", "reservation id", "trip id"] },
    { term: "pickup location", keywords: ["pickup", "pickup location", "pickup point", "from location"] },
    { term: "drop location", keywords: ["drop", "drop location", "drop point", "to location", "destination"] },
    { term: "amount", keywords: ["amount", "price", "cost", "fare", "billing amount", "invoice amount"] },
    { term: "status", keywords: ["status", "current status", "booking status", "ticket status"] }
  ],
  
  // Vehicle Types
  vehicles: [
    { term: "sedan", keywords: ["sedan", "car", "regular car", "4-seater"] },
    { term: "suv", keywords: ["suv", "sports utility vehicle", "big car", "7-seater"] },
    { term: "hatchback", keywords: ["hatchback", "small car", "compact car"] },
    { term: "tempo traveller", keywords: ["tempo", "tempo traveller", "mini bus", "12-seater", "tempo traveler"] },
    { term: "bus", keywords: ["bus", "coach", "large vehicle", "passenger bus"] },
    { term: "luxury car", keywords: ["luxury", "premium car", "executive car", "high-end car"] },
    { term: "ets", keywords: ["ets", "employee transport", "staff transport", "office transport"] }
  ],
  
  // Service Categories (Expanded)
  services: [
    { term: "facility management", keywords: ["facility management", "fm services", "facility services", "facilities"] },
    { term: "housekeeping", keywords: ["housekeeping", "cleaning", "janitorial", "maintenance", "upkeep"] },
    { term: "security", keywords: ["security", "security services", "guards", "surveillance", "protection"] },
    { term: "transportation", keywords: ["transportation", "transport", "cab services", "car rental", "mobility", "booking", "book"] },
    { term: "catering", keywords: ["catering", "food services", "canteen", "pantry", "dining"] },
    { term: "ets", keywords: ["ets", "employee transport service", "staff bus", "office transport"] },
    { term: "corporate transport", keywords: ["corporate transport", "business travel", "executive transport"] },
    { term: "event transport", keywords: ["event transport", "conference transport", "meeting transport"] },
    { term: "outstation", keywords: ["outstation", "long distance", "intercity", "out of city"] }
  ],
  
  // Status Values
  statuses: [
    { term: "pending", keywords: ["pending", "waiting", "in queue", "not started"] },
    { term: "in progress", keywords: ["in progress", "ongoing", "working", "processing"] },
    { term: "completed", keywords: ["completed", "finished", "done", "resolved", "closed"] },
    { term: "cancelled", keywords: ["cancelled", "canceled", "terminated", "aborted"] },
    { term: "confirmed", keywords: ["confirmed", "approved", "accepted", "verified"] },
    { term: "assigned", keywords: ["assigned", "allocated", "designated"] },
    { term: "dispatched", keywords: ["dispatched", "sent", "deployed"] }
  ],
  
  // Industry Terms
  industries: [
    { term: "it services", keywords: ["it", "information technology", "software", "tech company"] },
    { term: "banking", keywords: ["bank", "banking", "financial services", "finance"] },
    { term: "healthcare", keywords: ["healthcare", "hospital", "medical", "pharma"] },
    { term: "manufacturing", keywords: ["manufacturing", "factory", "production", "industry"] },
    { term: "education", keywords: ["education", "school", "college", "university", "institute"] },
    { term: "government", keywords: ["government", "public sector", "administration", "ministry"] }
  ]
};

// Enhanced terminology matching function
function findBestTermMatch(query: string): { term: string; path: string; confidence: number; category: string } | null {
  const q = query.toLowerCase().trim();
  let bestMatch = null;
  let highestScore = 0;
  
  // Check navigation items first (highest priority)
  for (const item of APP_TERMINOLOGY.navigation) {
    for (const keyword of item.keywords) {
      if (q.includes(keyword) || keyword.includes(q)) {
        const score = calculateMatchScore(q, keyword, 0.95); // High base score for navigation
        if (score > highestScore) {
          highestScore = score;
          bestMatch = { term: item.term, path: item.path, confidence: score, category: 'navigation' };
        }
      }
    }
  }
  
  // Check vehicle types (high priority for transportation)
  for (const vehicle of APP_TERMINOLOGY.vehicles) {
    for (const keyword of vehicle.keywords) {
      if (q.includes(keyword) || keyword.includes(q)) {
        const score = calculateMatchScore(q, keyword, 0.9); // High base score for vehicles
        if (score > highestScore) {
          highestScore = score;
          bestMatch = { term: vehicle.term, path: "/car-rentals", confidence: score, category: 'vehicle' };
        }
      }
    }
  }
  
  // Check service categories (medium-high priority)
  for (const service of APP_TERMINOLOGY.services) {
    for (const keyword of service.keywords) {
      if (q.includes(keyword) || keyword.includes(q)) {
        const score = calculateMatchScore(q, keyword, 0.85); // Medium-high base score for services
        if (score > highestScore) {
          highestScore = score;
          // Route transportation services to car-rentals, others to enquiries
          const path = (service.term === "transportation" || service.term === "corporate transport") ? "/car-rentals" : "/enquiries";
          bestMatch = { term: service.term, path: path, confidence: score, category: 'service' };
        }
      }
    }
  }
  
  // Check field names (medium priority)
  for (const field of APP_TERMINOLOGY.fields) {
    for (const keyword of field.keywords) {
      if (q.includes(keyword) || keyword.includes(q)) {
        const score = calculateMatchScore(q, keyword, 0.8); // Medium base score for fields
        if (score > highestScore) {
          highestScore = score;
          bestMatch = { term: field.term, path: "", confidence: score, category: 'field' };
        }
      }
    }
  }
  
  // Check status values (medium priority)
  for (const status of APP_TERMINOLOGY.statuses) {
    for (const keyword of status.keywords) {
      if (q.includes(keyword) || keyword.includes(q)) {
        const score = calculateMatchScore(q, keyword, 0.75); // Medium base score for statuses
        if (score > highestScore) {
          highestScore = score;
          bestMatch = { term: status.term, path: "/", confidence: score, category: 'status' };
        }
      }
    }
  }
  
  // Check industry terms (lower priority)
  for (const industry of APP_TERMINOLOGY.industries) {
    for (const keyword of industry.keywords) {
      if (q.includes(keyword) || keyword.includes(q)) {
        const score = calculateMatchScore(q, keyword, 0.7); // Lower base score for industries
        if (score > highestScore) {
          highestScore = score;
          bestMatch = { term: industry.term, path: "/enquiries", confidence: score, category: 'industry' };
        }
      }
    }
  }
  
  return highestScore > 0.6 ? bestMatch : null;
}

// Business context and information provider
function generateBusinessContext(query: string): string {
  const q = query.toLowerCase();
  
  // About TAT/Company information
  if (/about.*tat|company.*info|what.*is.*tat|tat.*services|who.*are.*you/.test(q)) {
    return `**About ${TAT_BUSINESS_CONTEXT.company.brand}**\n\n` +
      `${TAT_BUSINESS_CONTEXT.company.name} is a comprehensive facility management company operating under the brand "${TAT_BUSINESS_CONTEXT.company.brand}" with the mantra "${TAT_BUSINESS_CONTEXT.company.tagline}".\n\n` +
      `**Our Mission:** ${TAT_BUSINESS_CONTEXT.mission}\n\n` +
      `**Core Services:**\n${TAT_BUSINESS_CONTEXT.services.core.map(s => `• ${s}`).join('\n')}\n\n` +
      `**Industries Served:** ${TAT_BUSINESS_CONTEXT.industries.join(', ')}\n\n` +
      `**Contact:** ${TAT_BUSINESS_CONTEXT.company.email} | ${TAT_BUSINESS_CONTEXT.company.website}`;
  }
  
  // Transportation services
  if (/transport|tatgo|cab|car.*rental|mobility/.test(q)) {
    return `**TAT Transportation Services (TatGO)**\n\n` +
      `${TAT_BUSINESS_CONTEXT.services.transportation.description}\n\n` +
      `**Service Types:**\n${TAT_BUSINESS_CONTEXT.services.transportation.types.map(t => `• ${t}`).join('\n')}\n\n` +
      `**Coverage:** ${TAT_BUSINESS_CONTEXT.services.transportation.coverage}\n\n` +
      `**Key Features:**\n• Real-time GPS tracking\n• Professional drivers\n• 24/7 customer support\n• Transparent billing`;
  }
  
  // Facility management services
  if (/facility.*management|fm.*services|facilities/.test(q)) {
    return `**TAT Facility Management Services**\n\n` +
      `${TAT_BUSINESS_CONTEXT.services.facilities.description}\n\n` +
      `**Specialties:**\n${TAT_BUSINESS_CONTEXT.services.facilities.specialties.map(s => `• ${s}`).join('\n')}\n\n` +
      `**Competitive Advantages:**\n${TAT_BUSINESS_CONTEXT.competitive_advantages.map(a => `• ${a}`).join('\n')}`;
  }
  
  return "";
}

// Calculate match score based on various factors
function calculateMatchScore(query: string, keyword: string, baseScore: number): number {
  const q = query.toLowerCase();
  const k = keyword.toLowerCase();
  
  // Exact match gets highest score
  if (q === k) return baseScore;
  
  // Query contains keyword or vice versa
  if (q.includes(k) || k.includes(q)) {
    const longer = q.length > k.length ? q : k;
    const shorter = q.length <= k.length ? q : k;
    const coverage = shorter.length / longer.length;
    return baseScore * (0.7 + (coverage * 0.3));
  }
  
  // Partial word match
  const qWords = q.split(/\s+/);
  const kWords = k.split(/\s+/);
  let matchedWords = 0;
  
  for (const qWord of qWords) {
    for (const kWord of kWords) {
      if (qWord.includes(kWord) || kWord.includes(qWord)) {
        matchedWords++;
        break;
      }
    }
  }
  
  if (matchedWords > 0) {
    const wordCoverage = matchedWords / Math.max(qWords.length, kWords.length);
    return baseScore * (0.5 + (wordCoverage * 0.4));
  }
  
  return 0;
}

export function registerAIRoutes(app: express.Application) {
  // AI Copilot endpoint for natural language queries
  app.post("/api/ai/interpret", async (req: Request, res: Response) => {
    try {
      const { query, feedbackHistory = [], user = { role: 'user' } } = req.body;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: "Query is required" });
      }

      const q = query.toLowerCase();

      // FIRST: Check if query is about business context/information
      const businessContext = generateBusinessContext(query);
      if (businessContext) {
        return res.json({
          action: "Business Information",
          path: "/",
          explanation: businessContext,
          confidence: 0.95,
          business_context: true
        });
      }

      // SECOND: Check app-specific terminology before anything else
      const termMatch = findBestTermMatch(query);
      if (termMatch && termMatch.confidence > 0.75) {
        let explanation = "";
        let action = "";
        let path = termMatch.path;
        
        switch (termMatch.category) {
          case 'navigation':
            action = `Navigate to ${termMatch.term}`;
            explanation = `Taking you to ${termMatch.term} based on your query about "${query}"`;
            break;
          case 'vehicle':
            action = "Vehicle Management";
            path = "/car-rentals";
            explanation = `Found vehicle type "${termMatch.term}" - taking you to Car Rentals to manage ${termMatch.term} bookings`;
            break;
          case 'service':
            action = "Service Management";
            path = "/enquiries";
            explanation = `Found service "${termMatch.term}" - taking you to Client Enquiries to manage this service type`;
            break;
          case 'field':
            // For field queries, suggest the most relevant page
            if (termMatch.term.includes('driver') || termMatch.term.includes('vehicle')) {
              path = "/car-rentals";
              action = "Car Rentals Management";
              explanation = `Found field "${termMatch.term}" - taking you to Car Rentals where you can manage this information`;
            } else if (termMatch.term.includes('company') || termMatch.term.includes('contact')) {
              path = "/enquiries";
              action = "Client Enquiries";
              explanation = `Found field "${termMatch.term}" - taking you to Client Enquiries where you can manage this information`;
            } else if (termMatch.term.includes('amount') || termMatch.term.includes('invoice')) {
              path = "/billing";
              action = "Billing Management";
              explanation = `Found field "${termMatch.term}" - taking you to Billing where you can manage this information`;
            } else {
              path = "/";
              action = "Dashboard";
              explanation = `Found field "${termMatch.term}" - showing you the dashboard for overview`;
            }
            break;
          case 'status':
            action = "Status Information";
            path = "/";
            explanation = `Showing dashboard to check items with status "${termMatch.term}" across all modules`;
            break;
          case 'industry':
            action = "Industry Services";
            path = "/enquiries";
            explanation = `Found industry "${termMatch.term}" - taking you to Client Enquiries to manage services for this industry`;
            break;
        }
        
        return res.json({
          action,
          path,
          explanation,
          confidence: Math.min(0.95, termMatch.confidence),
          terminology_match: {
            matched_term: termMatch.term,
            category: termMatch.category,
            original_query: query
          }
        });
      }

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
          action: "TatGO Services",
          path: "/car-rentals",
          explanation: "Book and manage transportation services through TatGO",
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

      // Enhanced AI learning and process guidance
      const isProcessLearning = /teach|learn|explain|guide|walk.*through|step.*step|process|workflow|how.*to/.test(q);
      
      if (isProcessLearning) {
        const processResponse = generateProcessGuidance(q, user);
        if (processResponse) {
          return res.json(processResponse);
        }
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
- /enquiries: Client enquiries
- /car-rentals: TatGO Services and transportation bookings  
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

  // Advanced AI Copilot Endpoints
  
  // Intent interpretation endpoint
  app.post("/api/ai/copilot/interpret", async (req: Request, res: Response) => {
    try {
      const { query, context } = req.body;
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: 'Query is required' });
      }

      const result = await interpret(query, context);
      res.json(result);
    } catch (error) {
      console.error('Intent interpretation error:', error);
      res.status(500).json({ error: 'Failed to interpret intent' });
    }
  });

  // Action execution endpoint with preview
  app.post("/api/ai/copilot/execute", async (req: Request, res: Response) => {
    try {
      const { intent, preview_only = true } = req.body;
      const userId = req.headers['user-id'] as string || 'anonymous';
      
      if (!intent) {
        return res.status(400).json({ error: 'Intent is required' });
      }

      const result = await execute(intent, userId, req, preview_only);
      res.json(result);
    } catch (error) {
      console.error('Action execution error:', error);
      res.status(500).json({ error: 'Failed to execute action' });
    }
  });

  // Confirmation endpoint for executing previewed actions
  app.post("/api/ai/copilot/confirm", async (req: Request, res: Response) => {
    try {
      const { intent, approved } = req.body;
      const userId = req.headers['user-id'] as string || 'anonymous';
      
      if (!intent || typeof approved !== 'boolean') {
        return res.status(400).json({ error: 'Intent and approval status are required' });
      }

      const executionResult = await execute(intent, userId, req, false);
      if (executionResult.confirm) {
        const result = await executionResult.confirm(approved);
        res.json(result);
      } else {
        res.status(400).json({ error: 'No confirmation handler available' });
      }
    } catch (error) {
      console.error('Confirmation error:', error);
      res.status(500).json({ error: 'Failed to confirm action' });
    }
  });

  // Audit trail endpoint
  app.get("/api/ai/copilot/audit", async (req: Request, res: Response) => {
    try {
      const userId = req.query.user_id as string;
      const limit = parseInt(req.query.limit as string) || 50;
      
      const auditTrail = getAuditTrail(userId, limit);
      res.json(auditTrail);
    } catch (error) {
      console.error('Audit trail error:', error);
      res.status(500).json({ error: 'Failed to retrieve audit trail' });
    }
  });
}

// Helper function to determine navigation path for intents
function getIntentPath(intent: Intent): string {
  switch (intent.kind) {
    case "CREATE_BOOKING":
    case "ASSIGN_DRIVER":
    case "CLOSE_TRIP":
      return "/car-rentals";
    case "GENERATE_BILL":
      return "/billing";
    case "CREATE_ENQUIRY":
      return "/enquiries";
    case "CREATE_SERVICE_TICKET":
      return "/service-tickets";
    case "UPDATE_STATUS":
    case "SEARCH_RECORDS":
      return "/";
    default:
      return "/";
  }
}