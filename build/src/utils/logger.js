"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = exports.Logger = void 0;
const database_1 = require("../database");
class Logger {
    logEvent(event) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const logEntry = {
                    eventType: event.eventType,
                    userId: event.userId || null,
                    guildId: event.guildId || null,
                    channelId: event.channelId || null,
                    data: event.data ? JSON.stringify(event.data) : null
                };
                yield database_1.db.insert(database_1.eventLogs).values(logEntry);
            }
            catch (error) {
                console.error('Error logging event:', error);
            }
        });
    }
    logCommand(userId, commandName, guildId, channelId, args) {
        return __awaiter(this, void 0, void 0, function* () {
            yield this.logEvent({
                eventType: 'command',
                userId,
                guildId,
                channelId,
                data: {
                    command: commandName,
                    args: args || {}
                }
            });
        });
    }
    logMemberJoin(userId, guildId, userTag) {
        return __awaiter(this, void 0, void 0, function* () {
            yield this.logEvent({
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
        });
    }
    logMemberLeave(userId, guildId, userTag) {
        return __awaiter(this, void 0, void 0, function* () {
            yield this.logEvent({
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
        });
    }
    logRoleUpdate(userId, guildId, userTag, addedRoles, removedRoles) {
        return __awaiter(this, void 0, void 0, function* () {
            yield this.logEvent({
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
        });
    }
    logModeration(eventType, userId, guildId, moderatorId, reason, duration) {
        return __awaiter(this, void 0, void 0, function* () {
            yield this.logEvent({
                eventType,
                userId,
                guildId,
                data: {
                    moderatorId,
                    reason: reason || 'No reason provided',
                    duration
                }
            });
        });
    }
}
exports.Logger = Logger;
exports.logger = new Logger();
