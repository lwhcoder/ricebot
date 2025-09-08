# 🎯 Discord Bot Leveling System

## Overview
This leveling system tracks user activity through messages and rewards them with XP, levels, and roles. Users gain XP by sending messages, and when they level up, they automatically receive new roles while previous level roles are removed.

## Features
- ✨ **XP Gain**: Users earn 15-25 XP per message (configurable)
- ⏱️ **Cooldown System**: 60-second cooldown between XP gains (configurable)
- 🏆 **Level Progression**: Automatic level calculation based on XP
- 🎭 **Role Management**: Automatic role assignment/removal on level up
- 📊 **Leaderboards**: Server-wide ranking system
- 🔧 **Admin Controls**: Full configuration management

## Commands

### User Commands
- `/level [user]` - Check your or someone's level and XP
- `/leaderboard [page]` - View the server's XP leaderboard

### Admin Commands
- `/setlevel <user> <level>` - Set a user's level (removes from current level)
- `/levelconfig toggle <enabled>` - Enable/disable the leveling system
- `/levelconfig xp <min> <max>` - Set XP gain range per message
- `/levelconfig cooldown <seconds>` - Set cooldown between XP gains
- `/levelconfig role <level> [role]` - Set/remove role for a level
- `/levelconfig channel [channel]` - Set/disable announcement channel
- `/levelconfig view` - View current configuration

## Setup Instructions

### 1. Configure Level Roles
Replace the role IDs in `src/data/levels/config.json` with your actual role IDs:

```json
{
  "levelRoles": {
    "5": "YOUR_LEVEL_5_ROLE_ID",
    "10": "YOUR_LEVEL_10_ROLE_ID",
    "15": "YOUR_LEVEL_15_ROLE_ID",
    "20": "YOUR_LEVEL_20_ROLE_ID",
    "25": "YOUR_LEVEL_25_ROLE_ID"
  }
}
```

### 2. Set Announcement Channel
Use `/levelconfig channel #your-announcements-channel` to set where level-up messages are sent.

### 3. Create Level Roles
Create roles in your Discord server for each level you want to reward:
- Level 5: "Active Member" 
- Level 10: "Regular"
- Level 15: "Veteran"
- Level 20: "Elder"
- Level 25: "Legend"

### 4. Deploy Commands
Run: `bun run deploy` to register the new slash commands.

## How It Works

### XP Formula
- **Level Calculation**: `level = floor(0.1 * sqrt(xp))`
- **XP for Level**: `xp = (level / 0.1)^2`

### Level Progression Examples
- Level 1: 100 XP
- Level 5: 2,500 XP  
- Level 10: 10,000 XP
- Level 15: 22,500 XP
- Level 20: 40,000 XP
- Level 25: 62,500 XP

### Role Management
When a user levels up:
1. All previous level roles are removed
2. The new level role is assigned (if configured)
3. An announcement is sent (if enabled)

## Configuration

### Default Settings
```json
{
  "enabled": true,
  "xpPerMessage": { "min": 15, "max": 25 },
  "cooldown": 60000,
  "announceInDM": false
}
```

### File Structure
```
src/data/levels/
├── users.json       # User XP and level data
└── config.json      # System configuration
```

## Troubleshooting

### Common Issues
1. **Bot not gaining XP**: Check if leveling is enabled with `/levelconfig view`
2. **Roles not assigned**: Verify role IDs in config and bot permissions
3. **Commands not working**: Ensure commands are deployed and bot has proper permissions

### Required Bot Permissions
- Read Messages
- Send Messages
- Manage Roles
- Embed Links
- Use Slash Commands

## Customization

You can modify the XP formula in `src/utils/leveling.ts`:
```typescript
public calculateLevelFromXP(xp: number): number {
    // Custom formula here
    return Math.floor(0.1 * Math.sqrt(xp));
}
```

## Support
If you need help setting up or customizing the leveling system, check the configuration with `/levelconfig view` and ensure all role IDs are correct.