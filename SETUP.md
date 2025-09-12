# 🚀 Rayina Voice Bot - Setup Guide

## Prerequisites

Before setting up the bot, make sure you have:

- **Node.js 18+** installed on your system
- **Redis server** running (local or cloud)
- **Discord Bot Token** from Discord Developer Portal
- **Discord Server** with appropriate permissions

## Step 1: Discord Bot Setup

### 1.1 Create a Discord Application
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application"
3. Give your bot a name (e.g., "Rayina Voice Bot")
4. Click "Create"

### 1.2 Create a Bot
1. In your application, go to the "Bot" section
2. Click "Add Bot"
3. Customize your bot's username and avatar
4. Copy the bot token (keep this secret!)

### 1.3 Set Bot Permissions
Required permissions:
- `Send Messages`
- `Use Slash Commands`
- `Manage Channels`
- `Connect` (Voice)
- `Speak` (Voice)
- `Move Members`
- `Manage Roles`

### 1.4 Invite Bot to Server
1. Go to "OAuth2" > "URL Generator"
2. Select scopes: `bot` and `applications.commands`
3. Select permissions (see above)
4. Copy the generated URL and open it in your browser
5. Select your server and authorize

## Step 2: Redis Setup

### Option A: Local Redis (Recommended for Development)
```bash
# Windows (using Chocolatey)
choco install redis-64

# macOS (using Homebrew)
brew install redis

# Linux (Ubuntu/Debian)
sudo apt-get install redis-server

# Start Redis
redis-server
```

### Option B: Docker Redis
```bash
docker run -d -p 6379:6379 --name redis redis:alpine
```

### Option C: Cloud Redis (Production)
- **Redis Cloud**: https://redis.com/try-free/
- **AWS ElastiCache**: https://aws.amazon.com/elasticache/
- **Google Cloud Memorystore**: https://cloud.google.com/memorystore

## Step 3: Bot Installation

### 3.1 Clone Repository
```bash
git clone https://github.com/rayanelhabib/BOT-One-tap-discord.git
cd BOT-One-tap-discord
```

### 3.2 Install Dependencies
```bash
npm install
```

### 3.3 Configure Environment
1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` file with your settings:
   ```env
   TOKEN=your_discord_bot_token_here
   REDIS_URL=redis://localhost:6379
   USE_GLOBAL=false
   PREFIX=.v
   LOG_LEVEL=info
   ```

## Step 4: Running the Bot

### 4.1 Development Mode
```bash
npm run dev
```

### 4.2 Production Mode
```bash
npm start
```

### 4.3 Using PM2 (Recommended for Production)
```bash
# Install PM2 globally
npm install -g pm2

# Start bot with PM2
pm2 start src/bot.js --name "rayina-voice-bot"

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

## Step 5: Server Configuration

### 5.1 Initial Setup
1. Invite the bot to your Discord server
2. Use the setup command in any channel:
   ```
   .v setup
   ```
3. Follow the interactive setup process
4. The bot will create necessary channels and categories

### 5.2 Verify Setup
Check if everything is working:
```
.v showsetup
.v ping
.v help
```

## Step 6: Advanced Configuration

### 6.1 Custom Prefix
You can change the command prefix by modifying the `.env` file:
```env
PREFIX=!
```

### 6.2 Global vs Guild Commands
- **Guild Commands** (default): Commands appear only in servers where the bot is added
- **Global Commands**: Commands appear in all servers (takes up to 1 hour to update)

To use global commands, set in `.env`:
```env
USE_GLOBAL=true
```

### 6.3 Logging Configuration
Set log level in `.env`:
```env
LOG_LEVEL=debug  # debug, info, warn, error
```

## Troubleshooting

### Common Issues

#### Bot Not Responding
- Check if the bot token is correct
- Verify the bot has necessary permissions
- Ensure Redis is running and accessible

#### Commands Not Working
- Make sure the bot is online
- Check if the prefix is correct (default: `.v`)
- Verify the bot has "Send Messages" permission

#### Redis Connection Error
- Ensure Redis server is running
- Check the Redis URL in `.env`
- Verify Redis is accessible from your network

#### Voice Channel Issues
- Ensure the bot has "Manage Channels" permission
- Check if the bot can create channels in the category
- Verify the setup was completed correctly

### Getting Help

1. **Check Logs**: Look in the `src/logs/` directory
2. **Discord Support**: Join our support server
3. **GitHub Issues**: Report bugs on GitHub
4. **Documentation**: Use `.v help` command in Discord

## Security Notes

- **Never share your bot token** publicly
- **Use environment variables** for sensitive data
- **Regularly update dependencies** for security patches
- **Monitor bot permissions** and remove unnecessary ones
- **Use Redis authentication** in production environments

## Performance Tips

- **Use PM2** for process management in production
- **Monitor Redis memory usage** and set appropriate limits
- **Regularly clean up logs** to prevent disk space issues
- **Use Redis persistence** to prevent data loss
- **Monitor bot uptime** and set up alerts

## Next Steps

After successful setup:

1. **Customize Commands**: Modify existing commands or add new ones
2. **Configure Permissions**: Set up role-based access control
3. **Monitor Performance**: Use logging and monitoring tools
4. **Scale Up**: Consider using multiple bot instances for large servers
5. **Contribute**: Help improve the bot by contributing to the project

---

**Need Help?** Join our [Discord Support Server](https://discord.gg/wyWGcKWssQ) or check the [GitHub Issues](https://github.com/rayanelhabib/BOT-One-tap-discord/issues).
