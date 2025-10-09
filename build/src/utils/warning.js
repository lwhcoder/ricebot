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
exports.warningSystem = exports.WarningSystem = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const database_1 = require("../database");
class WarningSystem {
    addWarning(userId, guildId, moderatorId, reason) {
        return __awaiter(this, void 0, void 0, function* () {
            const newWarning = {
                userId,
                guildId,
                moderatorId,
                reason,
                active: true
            };
            const [warning] = yield database_1.db.insert(database_1.userWarnings).values(newWarning).returning();
            return warning;
        });
    }
    getWarnings(userId_1, guildId_1) {
        return __awaiter(this, arguments, void 0, function* (userId, guildId, activeOnly = true) {
            const conditions = [
                (0, drizzle_orm_1.eq)(database_1.userWarnings.userId, userId),
                (0, drizzle_orm_1.eq)(database_1.userWarnings.guildId, guildId)
            ];
            if (activeOnly) {
                conditions.push((0, drizzle_orm_1.eq)(database_1.userWarnings.active, true));
            }
            return yield database_1.db
                .select()
                .from(database_1.userWarnings)
                .where((0, drizzle_orm_1.and)(...conditions))
                .orderBy(database_1.userWarnings.createdAt);
        });
    }
    getWarningCount(userId_1, guildId_1) {
        return __awaiter(this, arguments, void 0, function* (userId, guildId, activeOnly = true) {
            var _a;
            const conditions = [
                (0, drizzle_orm_1.eq)(database_1.userWarnings.userId, userId),
                (0, drizzle_orm_1.eq)(database_1.userWarnings.guildId, guildId)
            ];
            if (activeOnly) {
                conditions.push((0, drizzle_orm_1.eq)(database_1.userWarnings.active, true));
            }
            const result = yield database_1.db
                .select({ count: (0, drizzle_orm_1.count)() })
                .from(database_1.userWarnings)
                .where((0, drizzle_orm_1.and)(...conditions));
            return ((_a = result[0]) === null || _a === void 0 ? void 0 : _a.count) || 0;
        });
    }
    removeWarning(warningId) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield database_1.db
                .update(database_1.userWarnings)
                .set({ active: false })
                .where((0, drizzle_orm_1.eq)(database_1.userWarnings.id, warningId))
                .returning();
            return result.length > 0;
        });
    }
    clearWarnings(userId, guildId) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield database_1.db
                .update(database_1.userWarnings)
                .set({ active: false })
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.userWarnings.userId, userId), (0, drizzle_orm_1.eq)(database_1.userWarnings.guildId, guildId), (0, drizzle_orm_1.eq)(database_1.userWarnings.active, true)))
                .returning();
            return result.length;
        });
    }
    getAllWarnings(guildId_1) {
        return __awaiter(this, arguments, void 0, function* (guildId, limit = 50) {
            return yield database_1.db
                .select()
                .from(database_1.userWarnings)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(database_1.userWarnings.guildId, guildId), (0, drizzle_orm_1.eq)(database_1.userWarnings.active, true)))
                .orderBy(database_1.userWarnings.createdAt)
                .limit(limit);
        });
    }
}
exports.WarningSystem = WarningSystem;
exports.warningSystem = new WarningSystem();
