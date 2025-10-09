import { eq, and, count } from 'drizzle-orm';
import { db, userWarnings, type UserWarning, type NewUserWarning } from '../database';

export class WarningSystem {
    public async addWarning(userId: string, guildId: string, moderatorId: string, reason: string): Promise<UserWarning> {
        const newWarning: NewUserWarning = {
            userId,
            guildId,
            moderatorId,
            reason,
            active: true
        };

        const [warning] = await db.insert(userWarnings).values(newWarning).returning();
        return warning;
    }

    public async getWarnings(userId: string, guildId: string, activeOnly: boolean = true): Promise<UserWarning[]> {
        const conditions = [
            eq(userWarnings.userId, userId),
            eq(userWarnings.guildId, guildId)
        ];

        if (activeOnly) {
            conditions.push(eq(userWarnings.active, true));
        }

        return await db
            .select()
            .from(userWarnings)
            .where(and(...conditions))
            .orderBy(userWarnings.createdAt);
    }

    public async getWarningCount(userId: string, guildId: string, activeOnly: boolean = true): Promise<number> {
        const conditions = [
            eq(userWarnings.userId, userId),
            eq(userWarnings.guildId, guildId)
        ];

        if (activeOnly) {
            conditions.push(eq(userWarnings.active, true));
        }

        const result = await db
            .select({ count: count() })
            .from(userWarnings)
            .where(and(...conditions));

        return result[0]?.count || 0;
    }

    public async removeWarning(warningId: number): Promise<boolean> {
        const result = await db
            .update(userWarnings)
            .set({ active: false })
            .where(eq(userWarnings.id, warningId))
            .returning();

        return result.length > 0;
    }

    public async clearWarnings(userId: string, guildId: string): Promise<number> {
        const result = await db
            .update(userWarnings)
            .set({ active: false })
            .where(and(
                eq(userWarnings.userId, userId),
                eq(userWarnings.guildId, guildId),
                eq(userWarnings.active, true)
            ))
            .returning();

        return result.length;
    }

    public async getAllWarnings(guildId: string, limit: number = 50): Promise<UserWarning[]> {
        return await db
            .select()
            .from(userWarnings)
            .where(and(
                eq(userWarnings.guildId, guildId),
                eq(userWarnings.active, true)
            ))
            .orderBy(userWarnings.createdAt)
            .limit(limit);
    }
}

export const warningSystem = new WarningSystem();