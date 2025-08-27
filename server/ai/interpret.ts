// AI Interpreter - Rule-first + LLM fallback with slot filling
import { Intent, IntentResult, INTENT_SLOTS, SlotDefinition } from './intents';
import knowledge from './knowledge.json';

// Normalize and extract entities from query
export function normalizeQuery(query: string): {
  normalized: string;
  entities: Record<string, any>;
} {
  const q = query.toLowerCase().trim();
  const entities: Record<string, any> = {};
  
  // Extract vehicle types
  for (const [vehicleType, aliases] of Object.entries(knowledge.vehicleTypes)) {
    for (const alias of aliases) {
      if (q.includes(alias.toLowerCase())) {
        entities.vehicleType = vehicleType;
        break;
      }
    }
  }
  
  // Extract booking types
  for (const [bookingType, aliases] of Object.entries(knowledge.bookingTypes)) {
    for (const alias of aliases) {
      if (q.includes(alias.toLowerCase())) {
        entities.bookingType = bookingType;
        break;
      }
    }
  }
  
  // Extract services
  for (const [service, aliases] of Object.entries(knowledge.services)) {
    for (const alias of aliases) {
      if (q.includes(alias.toLowerCase())) {
        entities.serviceCategory = service;
        break;
      }
    }
  }
  
  // Extract priorities
  for (const [priority, aliases] of Object.entries(knowledge.priorities)) {
    for (const alias of aliases) {
      if (q.includes(alias.toLowerCase())) {
        entities.priority = priority;
        break;
      }
    }
  }
  
  // Extract phone numbers (10 digits only)
  const phoneMatch = q.match(/\b\d{10}\b/);
  if (phoneMatch) {
    entities.phone = phoneMatch[0];
  }
  
  // Extract customer names (after 'for', 'contact', or before phone numbers)
  const nameAfterFor = q.match(/\bfor\s+([a-z]+)(?:\s+\d{10})?/i);
  const nameAfterContact = q.match(/\bcontact\s+([a-z]+)(?:\s+\d{10})?/i);
  const nameBeforePhone = q.match(/\b([a-z]+)\s+\d{10}\b/i);
  
  if (nameAfterFor && nameAfterFor[1]) entities.customerName = nameAfterFor[1];
  else if (nameAfterContact && nameAfterContact[1]) entities.customerName = nameAfterContact[1];
  else if (nameBeforePhone && nameBeforePhone[1]) entities.customerName = nameBeforePhone[1];
  
  // Extract company names (common patterns)
  const companyPatterns = [
    /\bcompany\s+([a-z0-9\s]+?)(?:\s|$)/i,
    /\bclient\s+([a-z0-9\s]+?)(?:\s|$)/i,
    /\((\w+)\)/,  // (People10)
    /\bfor\s+([a-z0-9\s]+?)\s+contact/i
  ];
  
  for (const pattern of companyPatterns) {
    const match = q.match(pattern);
    if (match && match[1]) {
      entities.company = match[1].trim();
      break;
    }
  }
  
  // Extract booking IDs (pattern: DDMMYYTXXX)
  const bookingIdMatch = q.match(/\b\d{6}T\d{3}\b/);
  if (bookingIdMatch) {
    entities.bookingId = bookingIdMatch[0];
  }
  
  // Extract AC preference
  if (q.includes('ac') && !q.includes('non-ac')) {
    entities.ac = true;
  } else if (q.includes('non-ac') || q.includes('nonac')) {
    entities.ac = false;
  }
  
  // Extract datetime patterns
  const now = new Date();
  if (q.includes('today')) {
    entities.date = now.toISOString().split('T')[0];
  } else if (q.includes('tomorrow')) {
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    entities.date = tomorrow.toISOString().split('T')[0];
  } else if (q.includes('next friday') || q.includes('friday')) {
    const friday = getNextFriday();
    entities.date = friday.toISOString().split('T')[0];
  } else if (q.includes('saturday')) {
    const saturday = getNextSaturday();
    entities.date = saturday.toISOString().split('T')[0];
  } else if (q.includes('monday')) {
    const monday = getNextMonday();
    entities.date = monday.toISOString().split('T')[0];
  }
  
  // Extract time patterns
  const timeMatch = q.match(/\b(\d{1,2})(:\d{2})?\s*(am|pm)\b/);
  if (timeMatch) {
    let hour = parseInt(timeMatch[1]);
    const minutes = timeMatch[2] ? timeMatch[2].substring(1) : '00';
    const period = timeMatch[3];
    
    if (period === 'pm' && hour !== 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;
    
    entities.time = `${hour.toString().padStart(2, '0')}:${minutes}`;
  }
  
  // Extract locations
  if (knowledge.locations?.common_pickups) {
    for (const location of knowledge.locations.common_pickups) {
      if (q.includes(location.toLowerCase())) {
        entities.pickup = location;
        break;
      }
    }
  }
  
  if (knowledge.locations?.common_drops) {
    for (const location of knowledge.locations.common_drops) {
      if (q.includes(location.toLowerCase())) {
        entities.drop = location;
        break;
      }
    }
  }
  
  // Extract client aliases  
  if (knowledge.clients?.aliases) {
    for (const [alias, fullName] of Object.entries(knowledge.clients.aliases)) {
      if (q.includes(alias.toLowerCase())) {
        entities.company = fullName;
        break;
      }
    }
  }
  
  return { normalized: q, entities };
}

// Helper functions for date calculations
function getNextFriday(): Date {
  const now = new Date();
  const daysToFriday = (5 - now.getDay() + 7) % 7;
  const friday = new Date(now);
  friday.setDate(now.getDate() + (daysToFriday === 0 ? 7 : daysToFriday));
  return friday;
}

function getNextSaturday(): Date {
  const now = new Date();
  const daysToSaturday = (6 - now.getDay() + 7) % 7;
  const saturday = new Date(now);
  saturday.setDate(now.getDate() + (daysToSaturday === 0 ? 7 : daysToSaturday));
  return saturday;
}

function getNextMonday(): Date {
  const now = new Date();
  const daysToMonday = (1 - now.getDay() + 7) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() + (daysToMonday === 0 ? 7 : daysToMonday));
  return monday;
}

// Validate phone number (must be exactly 10 digits)
function validatePhone(phone: string): boolean {
  return /^\d{10}$/.test(phone);
}

// Rule-based intent detection
export function detectIntent(query: string): IntentResult {
  const { normalized: q, entities } = normalizeQuery(query);
  
  // CREATE_BOOKING patterns - Enhanced with training data patterns
  const bookingTriggers = [
    /\b(book|create|make|schedule|reserve|hire|arrange)\b.*\b(booking|trip|ride|car|cab|taxi|vehicle|sedan|suv|crysta|hatchback|bus)\b/,
    /\b(need|want|require)\b.*\b(car|cab|taxi|vehicle|sedan|suv|crysta|hatchback|bus)\b/,
    /\b(book|need|hire)\s+(sedan|suv|crysta|hatchback|tempo|bus|mini bus)\b/,
    /\b(airport|outstation)\b.*\b(pickup|drop|trip)\b/,
    /\b(ets|employee transport)\b.*\b(adhoc|pickup|drop)\b/,
    /\b(custom|package)\s+booking\b/,
    /\b\d+\s+(hours?|hrs?)\b.*\b(trip|booking|ride)\b/,
    /\b(pickup|drop)\b.*\b(from|to)\b/
  ];
  
  const isBookingIntent = bookingTriggers.some(pattern => pattern.test(q));
  
  if (isBookingIntent) {
    
    const intent: Partial<Intent> = {
      kind: "CREATE_BOOKING",
      vehicleType: entities.vehicleType || "SEDAN",
      bookingType: entities.bookingType || "H8",
      ac: entities.ac !== undefined ? entities.ac : true,
      route: {
        pickup: entities.pickup || "",
        drop: entities.drop || ""
      }
    };
    
    if (entities.phone && validatePhone(entities.phone)) {
      intent.phone = entities.phone;
    }
    if (entities.customerName) (intent as any).customerName = entities.customerName;
    if (entities.company) (intent as any).company = entities.company;
    if (entities.date && entities.time) {
      intent.datetimeIST = `${entities.date}T${entities.time}:00`;
    } else if (entities.date) {
      intent.datetimeIST = `${entities.date}T09:00:00`; // Default to 9 AM
    }
    
    const missingSlots = findMissingSlots("CREATE_BOOKING", intent);
    
    // Calculate confidence based on completeness and validation
    let confidence = 0.85; // Base confidence for booking detection
    if (entities.vehicleType) confidence += 0.05;
    if (entities.phone && validatePhone(entities.phone)) confidence += 0.05;
    if (entities.customerName) confidence += 0.05;
    if (entities.company) confidence += 0.05;
    if (entities.date) confidence += 0.05;
    
    // Lower confidence if critical validation fails
    if (entities.phone && !validatePhone(entities.phone)) {
      missingSlots.push({
        field: "phone",
        prompt: "Customer phone number (must be 10 digits)?",
        required: true,
        type: "string",
        validation: "phone"
      });
      confidence = Math.max(0.6, confidence - 0.2);
    }
    
    if (missingSlots.length === 0) {
      return {
        ok: true,
        intent: intent as Intent,
        confidence: Math.min(0.95, confidence),
        explanation: `Detected complete booking request for ${intent.vehicleType} (${intent.bookingType})`
      };
    }
    
    return {
      ok: false,
      needs: missingSlots.slice(0, 2), // Limit to 2 questions at a time
      confidence: Math.max(0.7, confidence),
      explanation: `Detected booking request, need ${missingSlots.length} more details`,
      partialIntent: intent
    };
  }
  
  // ASSIGN_DRIVER patterns
  if (/\b(assign|allocate|give|set)\b.*\b(driver|chauffeur)\b/.test(q) ||
      /\b(driver|chauffeur)\b.*\b(assign|allocate)\b/.test(q)) {
    
    const intent: Partial<Intent> = {
      kind: "ASSIGN_DRIVER"
    };
    
    if (entities.bookingId) (intent as any).bookingId = entities.bookingId;
    
    // Extract driver name (simple pattern)
    const driverMatch = q.match(/\b(driver|chauffeur)\s+(\w+)/);
    if (driverMatch && driverMatch[2]) {
      (intent as any).driverName = driverMatch[2];
    }
    
    // Extract vehicle number
    const vehicleMatch = q.match(/\b[A-Z]{2}\d{2}[A-Z]{2}\d{4}\b/i);
    if (vehicleMatch && vehicleMatch[0]) {
      (intent as any).vehicleNumber = vehicleMatch[0].toUpperCase();
    }
    
    const missingSlots = findMissingSlots("ASSIGN_DRIVER", intent);
    
    if (missingSlots.length === 0) {
      return {
        ok: true,
        intent: intent as Intent,
        confidence: 0.85,
        explanation: `Detected driver assignment${entities.bookingId ? ` for ${entities.bookingId}` : ''}`
      };
    } else {
      return {
        ok: false,
        needs: missingSlots,
        confidence: 0.85,
        explanation: `Detected driver assignment${entities.bookingId ? ` for ${entities.bookingId}` : ''}`,
        partialIntent: intent
      };
    }
  }
  
  // CLOSE_TRIP patterns
  if (/\b(close|complete|finish|end)\b.*\b(trip|booking|ride)\b/.test(q) ||
      /\btrip\b.*\b(close|complete|finish|end)\b/.test(q)) {
    
    const intent: Partial<Intent> = {
      kind: "CLOSE_TRIP"
    };
    
    if (entities.bookingId) (intent as any).bookingId = entities.bookingId;
    
    // Extract KM readings
    const kmMatch = q.match(/\b(\d+)\s*(?:→|to|–)\s*(\d+)\s*km/);
    if (kmMatch && kmMatch[1] && kmMatch[2]) {
      (intent as any).openKm = parseInt(kmMatch[1]);
      (intent as any).closeKm = parseInt(kmMatch[2]);
    }
    
    // Extract time range
    const timeMatch = q.match(/\b(\d{1,2}:\d{2})\s*(?:→|to|–)\s*(\d{1,2}:\d{2})\b/);
    if (timeMatch && timeMatch[1] && timeMatch[2]) {
      (intent as any).openTime = timeMatch[1];
      (intent as any).closeTime = timeMatch[2];
    }
    
    // Extract toll and parking
    const tollMatch = q.match(/\btoll\s+(\d+)/);
    if (tollMatch && tollMatch[1]) (intent as any).toll = parseInt(tollMatch[1]);
    
    const parkingMatch = q.match(/\bparking\s+(\d+)/);
    if (parkingMatch && parkingMatch[1]) (intent as any).parking = parseInt(parkingMatch[1]);
    
    const missingSlots = findMissingSlots("CLOSE_TRIP", intent);
    
    if (missingSlots.length === 0) {
      return {
        ok: true,
        intent: intent as Intent,
        confidence: 0.85,
        explanation: `Detected trip closure${entities.bookingId ? ` for ${entities.bookingId}` : ''}`
      };
    } else {
      return {
        ok: false,
        needs: missingSlots,
        confidence: 0.85,
        explanation: `Detected trip closure${entities.bookingId ? ` for ${entities.bookingId}` : ''}`,
        partialIntent: intent
      };
    }
  }
  
  // GENERATE_BILL patterns
  if (/\b(generate|create|make|show)\b.*\b(bill|invoice|payment)\b/.test(q) ||
      /\b(bill|invoice)\b.*\b(generate|create|make|show)\b/.test(q)) {
    
    const intent: Partial<Intent> = {
      kind: "GENERATE_BILL",
      dryRun: q.includes('preview') || q.includes('dry run') || q.includes('check')
    };
    
    if (entities.bookingId) (intent as any).bookingId = entities.bookingId;
    
    const missingSlots = findMissingSlots("GENERATE_BILL", intent);
    
    if (missingSlots.length === 0) {
      return {
        ok: true,
        intent: intent as Intent,
        confidence: 0.9,
        explanation: `Detected ${intent.dryRun ? 'bill preview' : 'bill generation'} request`
      };
    } else {
      return {
        ok: false,
        needs: missingSlots,
        confidence: 0.9,
        explanation: `Detected ${intent.dryRun ? 'bill preview' : 'bill generation'} request`,
        partialIntent: intent
      };
    }
  }
  
  // CREATE_ENQUIRY patterns
  if (/\b(create|add|new)\b.*\b(enquiry|inquiry|lead)\b/.test(q) ||
      /\b(enquiry|inquiry|lead)\b.*\b(create|add|new)\b/.test(q)) {
    
    const intent: Partial<Intent> = {
      kind: "CREATE_ENQUIRY"
    };
    
    if (entities.company) (intent as any).company = entities.company;
    if (entities.phone) (intent as any).phone = entities.phone;
    if (entities.serviceCategory) (intent as any).serviceCategory = entities.serviceCategory;
    
    const missingSlots = findMissingSlots("CREATE_ENQUIRY", intent);
    
    if (missingSlots.length === 0) {
      return {
        ok: true,
        intent: intent as Intent,
        confidence: 0.8,
        explanation: `Detected enquiry creation request`
      };
    } else {
      return {
        ok: false,
        needs: missingSlots,
        confidence: 0.8,
        explanation: `Detected enquiry creation request`,
        partialIntent: intent
      };
    }
  }
  
  // CREATE_SERVICE_TICKET patterns
  if (/\b(create|add|new|raise)\b.*\b(ticket|issue|complaint)\b/.test(q) ||
      /\b(ticket|issue|complaint)\b.*\b(create|add|new|raise)\b/.test(q)) {
    
    const intent: Partial<Intent> = {
      kind: "CREATE_SERVICE_TICKET"
    };
    
    if (entities.priority) (intent as any).priority = entities.priority;
    if (entities.serviceCategory) (intent as any).serviceCategory = entities.serviceCategory;
    
    const missingSlots = findMissingSlots("CREATE_SERVICE_TICKET", intent);
    
    if (missingSlots.length === 0) {
      return {
        ok: true,
        intent: intent as Intent,
        confidence: 0.8,
        explanation: `Detected service ticket creation request`
      };
    } else {
      return {
        ok: false,
        needs: missingSlots,
        confidence: 0.8,
        explanation: `Detected service ticket creation request`,
        partialIntent: intent
      };
    }
  }
  
  // No confident match
  return {
    ok: false,
    needs: [],
    confidence: 0.3,
    explanation: "Could not confidently detect intent from query"
  };
}

// Find missing required slots for an intent
function findMissingSlots(intentKind: string, partialIntent: Partial<Intent>): SlotDefinition[] {
  const requiredSlots = INTENT_SLOTS[intentKind] || [];
  const missing: SlotDefinition[] = [];
  
  for (const slot of requiredSlots) {
    if (slot.required) {
      const value = getNestedValue(partialIntent, slot.field);
      if (!value || value === "" || value === undefined) {
        missing.push(slot);
      }
    }
  }
  
  return missing;
}

// Helper to get nested object values
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

// Main interpretation function
export async function interpret(query: string, context?: { role?: string; userId?: string }): Promise<IntentResult> {
  // First, try rule-based detection
  const ruleResult = detectIntent(query);
  
  // If rule-based detection has high confidence, return it
  if (ruleResult.confidence >= 0.8) {
    return ruleResult;
  }
  
  // TODO: Add LLM fallback for complex queries
  // For now, return the rule-based result
  return ruleResult;
}