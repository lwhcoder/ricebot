import { db, eventLogs, type NewEventLog } from '../database';

export interface LogEvent {
    eventType: string;
    userId?: string;
    guildId?: string;
    channelId?: string;
    data?: any;
}

export class Logger {
    public async logEvent(event: LogEvent): Promise<void> {
        try {
            const logEntry: NewEventLog = {
                eventType: event.eventType,
                userId: event.userId || null,
                guildId: event.guildId || null,
                channelId: event.channelId || null,
                data: event.data ? JSON.stringify(event.data) : null
            };

            await db.insert(eventLogs).values(logEntry);
        } catch (error) {
            console.error('Error logging event:', error);
        }
    }

    public async logCommand(userId: string, commandName: string, guildId?: string, channelId?: string, args?: any): Promise<void> {
        await this.logEvent({
            eventType: 'command',
            userId,
            guildId,
            channelId,
            data: {
                command: commandName,
                args: args || {}
            }
        });
    }

    public async logMemberJoin(userId: string, guildId: string, userTag: string): Promise<void> {
        await this.logEvent({
            eventType: 'member_join',
            userId,
            guildId,
            data: {
                user: {
                    id: userId,
                    tag: userTag
                }
            }
        });
    }

    public async logMemberLeave(userId: string, guildId: string, userTag: string): Promise<void> {
        await this.logEvent({
            eventType: 'member_leave',
            userId,
            guildId,
            data: {
                user: {
                    id: userId,
                    tag: userTag
                }
            }
        });
    }

    public async logRoleUpdate(userId: string, guildId: string, userTag: string, addedRoles: string[], removedRoles: string[]): Promise<void> {
        await this.logEvent({
            eventType: 'role_update',
            userId,
            guildId,
            data: {
                user: {
                    id: userId,
                    tag: userTag
                },
                addedRoles,
                removedRoles
            }
        });
    }

    public async logModeration(eventType: string, userId: string, guildId: string, moderatorId: string, reason?: string, duration?: number): Promise<void> {
        await this.logEvent({
            eventType,
            userId,
            guildId,
            data: {
                moderatorId,
                reason: reason || 'No reason provided',
                duration
            }
        });
    }
}

export const logger = new Logger();