// Audit service for logging all system activities

import crypto from "crypto";
import { db } from "../db";
import { auditEvents } from "@shared/schema";
import type { Request } from "express";

export interface AuditMeta {
  module: string; // e.g., "vendor-billing", "service-partners", "bookings"
  action: "IMPORT" | "EXPORT" | "DELETE" | "CREATE" | "UPDATE" | "GENERATE_INVOICE" | "ASSIGN_DRIVER" | "START_TRIP" | "END_TRIP" | string;
  fileName?: string;
  rowCount?: number;
  errorsCount?: number;
  message?: string;
  entityId?: string; // ID of the affected entity
  payload?: unknown; // filters, columns, form data, etc.
  success?: boolean;
}

// Extended request type with user
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: "admin" | "manager" | "user" | "super_admin";
    permissions: string[];
  };
}

export async function audit(req: AuthenticatedRequest, meta: AuditMeta): Promise<void> {
  try {
    // Create payload hash if payload exists
    const payloadHash = meta.payload
      ? crypto.createHash("sha256").update(JSON.stringify(meta.payload)).digest("hex")
      : undefined;

    // Get client IP (handle reverse proxy headers)
    const ip = req.ip || 
               req.headers['x-forwarded-for'] as string ||
               req.headers['x-real-ip'] as string ||
               req.connection.remoteAddress ||
               'unknown';

    // Extract user agent
    const userAgent = String(req.headers["user-agent"] || "unknown");

    await db.insert(auditEvents).values({
      id: crypto.randomUUID(),
      occurredAt: new Date(),
      
      // Actor information
      actorId: req.user?.id || 'system',
      actorName: req.user?.username || 'System',
      actorRole: req.user?.role || 'system',
      
      // Action and scope
      action: meta.action,
      module: meta.module,
      entityId: meta.entityId,
      
      // File or query details
      fileName: meta.fileName,
      rowCount: meta.rowCount,
      errorsCount: meta.errorsCount ?? 0,
      payloadHash,
      
      // Request context
      ip: Array.isArray(ip) ? ip[0] : ip,
      userAgent: userAgent.substring(0, 400), // Truncate to fit column
      
      // Outcome
      success: meta.success ?? true,
      message: meta.message
    });

    console.log(`🔍 AUDIT: ${req.user?.username || 'System'} (${req.user?.role || 'system'}) ${meta.action} in ${meta.module}${meta.message ? ' - ' + meta.message : ''}`);
  } catch (error) {
    console.error('Failed to write audit log:', error);
    // Don't throw - audit failures shouldn't break the main operation
  }
}

// Convenience function for successful operations
export async function auditSuccess(req: AuthenticatedRequest, meta: Omit<AuditMeta, 'success'>): Promise<void> {
  return audit(req, { ...meta, success: true });
}

// Convenience function for failed operations
export async function auditError(req: AuthenticatedRequest, meta: Omit<AuditMeta, 'success'>, error: Error): Promise<void> {
  return audit(req, { 
    ...meta, 
    success: false, 
    message: meta.message ? `${meta.message}: ${error.message}` : error.message 
  });
}

// Helper to create audit entries for bulk operations
export async function auditBulkOperation(
  req: AuthenticatedRequest, 
  module: string, 
  action: string, 
  results: { success: number; errors: number; total: number },
  fileName?: string
): Promise<void> {
  return audit(req, {
    module,
    action,
    ...(fileName && { fileName }),
    rowCount: results.total,
    errorsCount: results.errors,
    message: `Processed ${results.success}/${results.total} records${results.errors > 0 ? ` with ${results.errors} errors` : ' successfully'}`,
    success: results.errors === 0
  });
}