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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bun_sqlite_1 = require("drizzle-orm/bun-sqlite");
const migrator_1 = require("drizzle-orm/bun-sqlite/migrator");
const bun_sqlite_2 = require("bun:sqlite");
const node_path_1 = __importDefault(require("node:path"));
const dbPath = node_path_1.default.join(__dirname, './bot.db');
const sqlite = new bun_sqlite_2.Database(dbPath);
const db = (0, bun_sqlite_1.drizzle)(sqlite);
function migrateDatabase() {
    return __awaiter(this, void 0, void 0, function* () {
        console.log('🚀 Running database migrations...');
        try {
            yield (0, migrator_1.migrate)(db, {
                migrationsFolder: node_path_1.default.join(__dirname, '../../drizzle')
            });
            console.log('✅ Database migrations completed successfully!');
        }
        catch (error) {
            console.error('❌ Database migration failed:', error);
            process.exit(1);
        }
        sqlite.close();
    });
}
migrateDatabase();
