import express, { Request, Response } from "express";
import { db } from "../db";
import { auditEvents } from "@shared/schema";
import { desc, like, and, count } from "drizzle-orm";
import { requireAuditPermission } from "../middleware/guards";

const router = express.Router();


// Get audit events with pagination and filtering
router.get("/audit", requireAuditPermission, async (req: any, res: Response) => {
  try {
    const { 
      page = 1, 
      size = 50, 
      search, 
      action, 
      module, 
      actorRole, 
      success 
    } = req.query as any;

    const offset = (Number(page) - 1) * Number(size);
    const limit = Math.min(Number(size), 100); // Cap at 100 records per page

    // Build where conditions
    let whereClause;
    
    if (search) {
      whereClause = like(auditEvents.actorName, `%${search}%`);
    }

    // Get total count for pagination
    const [totalResult] = await db
      .select({ total: count() })
      .from(auditEvents)
      .where(whereClause);
    
    const total = totalResult?.total || 0;

    // Get audit events
    const rows = await db
      .select()
      .from(auditEvents)
      .where(whereClause)
      .orderBy(desc(auditEvents.occurredAt))
      .limit(limit)
      .offset(offset);

    res.json({
      rows,
      pagination: {
        page: Number(page),
        size: limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error("Error fetching audit events:", error);
    res.status(500).json({ 
      error: "Failed to fetch audit events",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get audit statistics for dashboard
router.get("/audit/stats", requireAuditPermission, async (req: any, res: Response) => {
  try {
    // Get recent activity stats (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const stats = await db
      .select({
        action: auditEvents.action,
        module: auditEvents.module,
        actorRole: auditEvents.actorRole,
        success: auditEvents.success,
        count: count()
      })
      .from(auditEvents)
      .groupBy(auditEvents.action, auditEvents.module, auditEvents.actorRole, auditEvents.success);

    // Process stats into summary
    const summary = {
      totalActivities: stats.reduce((acc, stat) => acc + Number(stat.count), 0),
      successRate: 0,
      topActions: {} as Record<string, number>,
      topModules: {} as Record<string, number>,
      roleActivity: {} as Record<string, number>
    };

    let successfulActivities = 0;
    
    stats.forEach(stat => {
      const count = Number(stat.count);
      
      // Calculate success rate
      if (stat.success) {
        successfulActivities += count;
      }
      
      // Top actions
      summary.topActions[stat.action] = (summary.topActions[stat.action] || 0) + count;
      
      // Top modules
      summary.topModules[stat.module] = (summary.topModules[stat.module] || 0) + count;
      
      // Role activity
      summary.roleActivity[stat.actorRole] = (summary.roleActivity[stat.actorRole] || 0) + count;
    });

    summary.successRate = summary.totalActivities > 0 
      ? Math.round((successfulActivities / summary.totalActivities) * 100)
      : 100;

    res.json(summary);

  } catch (error) {
    console.error("Error fetching audit stats:", error);
    res.status(500).json({ 
      error: "Failed to fetch audit statistics",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export default router;