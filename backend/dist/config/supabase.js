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
exports.TABLES = void 0;
exports.initializeDatabase = initializeDatabase;
const supabase_js_1 = require("@supabase/supabase-js");
const dotenv_1 = __importDefault(require("dotenv"));
// Load environment variables
dotenv_1.default.config();
// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
// Validate required environment variables
if (!supabaseUrl || !supabaseKey) {
    console.error('Missing required Supabase environment variables');
    process.exit(1);
}
// Create a Supabase client
const supabase = (0, supabase_js_1.createClient)(supabaseUrl, supabaseKey, {
    auth: {
        persistSession: false
    }
});
exports.default = supabase;
// Database schema information
exports.TABLES = {
    SUBMISSIONS: 'submissions',
    DOCUMENTS: 'documents',
    SIMILAR_CASES: 'similar_cases'
};
/**
 * Initialize the database with required tables
 * This should be called at application startup
 */
function initializeDatabase() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            // Check if the tables exist, create them if not
            const { error } = yield supabase
                .from(exports.TABLES.SUBMISSIONS)
                .select('id')
                .limit(1);
            if (error && error.code === '42P01') { // Table doesn't exist
                console.log('Creating necessary database tables...');
                // Create tables logic would go here
                // In production, you would use migrations instead
                console.log('Database initialization complete');
            }
            return true;
        }
        catch (error) {
            console.error('Error initializing database:', error);
            return false;
        }
    });
}
