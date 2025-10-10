// Private Server Configuration
// This file contains server-specific settings for your private Discord bot

export const SERVER_CONFIG = {
    // Your server's specific channel IDs
    CHANNELS: {
        WELCOME: '1397002239243194460',     // Welcome messages
        GOODBYE: '1397002280787644557',     // Leave messages
        LOGS: '',                           // Bot logs (optional)
        SUGGESTIONS: '',                    // Suggestions channel (optional)
        MODERATION: ''                      // Moderation logs (optional)
    },
    
    // Server-specific settings
    SETTINGS: {
        // Leveling system
        LEVELING: {
            ENABLED: true,
            XP_PER_MESSAGE: { MIN: 15, MAX: 25 },
            XP_COOLDOWN: 60000, // 1 minute
            LEVEL_UP_ANNOUNCEMENT: true
        },
        
        // Moderation settings
        MODERATION: {
            AUTO_ROLE_ON_JOIN: '', // Role ID to auto-assign (optional)
            MUTE_ROLE: '',         // Mute role ID (optional)
            LOG_ALL_ACTIONS: true
        },
        
        // Reaction roles
        REACTION_ROLES: {
            ENABLED: true,
            MAX_ROLES_PER_MESSAGE: 20,
            AUTO_CLEANUP: true
        }
    },
    
    // Server information
    INFO: {
        NAME: 'Your Private Server',
        DESCRIPTION: 'A private Discord community',
        OWNER_ID: '', // Your Discord user ID
        BOT_PREFIX: '!', // Legacy prefix if needed
    }
};

// Helper function to check if user is server owner/admin
export function isServerAdmin(userId: string): boolean {
    return userId === SERVER_CONFIG.INFO.OWNER_ID;
}

// Helper function to get channel by type
export function getChannel(type: keyof typeof SERVER_CONFIG.CHANNELS) {
    return SERVER_CONFIG.CHANNELS[type];
}