# 🎵 Rayina Voice Bot - Discord Voice Channel Manager

<div align="center">

![Discord.js](https://img.shields.io/badge/Discord.js-v14-5865F2?style=for-the-badge&logo=discord&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-v18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-Database-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

**A powerful Discord bot for managing temporary voice channels with advanced features**

[![Invite Bot](https://img.shields.io/badge/Invite-Bot-5865F2?style=for-the-badge&logo=discord)](https://discord.com/api/oauth2/authorize?client_id=YOUR_BOT_ID&permissions=8&scope=bot%20applications.commands)
[![Support Server](https://img.shields.io/badge/Support-Server-5865F2?style=for-the-badge&logo=discord)](https://discord.gg/wyWGcKWssQ)

</div>

---

## ✨ Features

### 🎯 **Core Voice Management**
- **Temporary Voice Channels**: Users can create custom voice channels by joining a designated channel
- **Auto-Deletion**: Empty channels are automatically deleted to keep your server clean
- **Channel Customization**: Rename, limit users, and manage channel settings
- **Smart Setup**: Easy server configuration with automatic channel creation

### 🛡️ **Advanced Access Control**
- **Blacklist System**: Block specific users from joining your voice channels
- **Whitelist System**: Allow only trusted users to access your channels
- **Manager System**: Grant co-owner permissions to trusted users
- **Role-Based Permissions**: Control access using Discord roles

### 🎮 **Interactive Features**
- **Button-Based Help**: Modern, interactive help system with categorized commands
- **Real-Time Updates**: Live status updates and channel information
- **Activity Integration**: Enable/disable Discord activities in voice channels
- **Camera & Streaming**: Control camera and streaming permissions

### ⚙️ **Administrative Tools**
- **Server Setup**: Comprehensive server configuration system
- **Permission Management**: Fine-grained control over bot permissions
- **Logging System**: Detailed logs for monitoring and debugging
- **Multi-Server Support**: Manage multiple Discord servers efficiently

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Redis server
- Discord Bot Token
- Discord Server with appropriate permissions

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/rayanelhabib/BOT-One-tap-discord.git
   cd BOT-One-tap-discord
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file:
   ```env
   TOKEN=your_discord_bot_token
   REDIS_URL=redis://localhost:6379
   USE_GLOBAL=false
   ```

4. **Start Redis server**
   ```bash
   # Using Docker
   docker run -d -p 6379:6379 redis:alpine
   
   # Or install Redis locally
   # Windows: Download from Redis website
   # macOS: brew install redis
   # Linux: sudo apt-get install redis-server
   ```

5. **Run the bot**
   ```bash
   npm start
   ```

---

## 📋 Commands

### 🎵 Voice Commands
| Command | Description | Usage |
|---------|-------------|-------|
| `.v help` | Show interactive help menu | `.v help [category]` |
| `.v setup` | Configure bot for your server | `.v setup` |
| `.v name` | Rename your voice channel | `.v name <new_name>` |
| `.v limit` | Set user limit for channel | `.v limit <number>` |
| `.v lock` | Lock your voice channel | `.v lock` |
| `.v unlock` | Unlock your voice channel | `.v unlock` |
| `.v hide` | Hide your voice channel | `.v hide` |
| `.v unhide` | Show your voice channel | `.v unhide` |
| `.v kick` | Kick user from channel | `.v kick @user` |
| `.v claim` | Claim ownership of channel | `.v claim` |
| `.v transfer` | Transfer ownership | `.v transfer @user` |

### 🛡️ Access Control
| Command | Description | Usage |
|---------|-------------|-------|
| `.v blacklist add` | Add user to blacklist | `.v bl add @user` |
| `.v blacklist remove` | Remove user from blacklist | `.v bl remove @user` |
| `.v whitelist add` | Add user to whitelist | `.v wl add @user` |
| `.v whitelist remove` | Remove user from whitelist | `.v wl remove @user` |
| `.v manager add` | Add channel manager | `.v man add @user` |
| `.v manager remove` | Remove channel manager | `.v man remove @user` |

### ⚙️ Admin Commands
| Command | Description | Usage |
|---------|-------------|-------|
| `.v showsetup` | Display current server setup | `.v showsetup` |
| `.v reset` | Reset channel settings | `.v reset` |
| `.v vcinfo` | Show channel information | `.v vcinfo` |

---

## 🏗️ Project Structure

```
rayina-voice-bot/
├── src/
│   ├── bot.js                 # Main bot file
│   ├── commands/
│   │   ├── prefix/           # Prefix commands (.v)
│   │   └── slash/            # Slash commands
│   ├── events/               # Discord.js events
│   ├── utils/                # Utility functions
│   └── logs/                 # Log files
├── package.json
├── README.md
└── LICENSE
```

---

## 🔧 Configuration

### Server Setup
1. Use `.v setup` command in your Discord server
2. The bot will create a voice channel for users to join
3. When users join this channel, they'll get their own temporary voice channel
4. Configure permissions and settings as needed

### Environment Variables
| Variable | Description | Required |
|----------|-------------|----------|
| `TOKEN` | Discord Bot Token | ✅ |
| `REDIS_URL` | Redis connection URL | ✅ |
| `USE_GLOBAL` | Use global slash commands | ❌ |

---

## 🛠️ Development

### Adding New Commands
1. Create a new file in `src/commands/prefix/`
2. Follow the existing command structure:
   ```javascript
   module.exports = {
     name: 'commandname',
     description: 'Command description',
     usage: '.v commandname <args>',
     async execute(message, args, client) {
       // Command logic here
     }
   };
   ```

### Database Schema
The bot uses Redis for data storage with the following key patterns:
- `guild:{guildId}:config` - Server configuration
- `user:{userId}:blacklist` - User blacklist data
- `user:{userId}:whitelist` - User whitelist data
- `channel:{channelId}:managers` - Channel manager data

---

## 📊 Performance

- **Optimized Event Handling**: Non-blocking event execution
- **Command Caching**: Frequently used commands are cached
- **Efficient Redis Usage**: Optimized data storage and retrieval
- **Memory Management**: Automatic cleanup of unused data

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style
- Use consistent indentation (2 spaces)
- Add comments for complex logic
- Follow existing naming conventions
- Test your changes thoroughly

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Rayan el Ahbib** (skz_rayan23)
- GitHub: [@skz_rayan23](https://github.com/skz_rayan23)
- Discord: skz_rayan23

---

## 🙏 Acknowledgments

- Discord.js community for the amazing library
- Redis team for the reliable database
- All contributors and users who helped improve this project

---

## 📞 Support

- **Discord Server**: [Join our support server](https://discord.gg/YOUR_SERVER)
- **Issues**: [Report bugs or request features](https://github.com/rayanelhabib/BOT-One-tap-discord/issues)
- **Documentation**: Check the help command in Discord

---

<div align="center">

**⭐ Star this repository if you found it helpful!**

Made with ❤️ by [Rayan el Ahbib](https://github.com/skz_rayan23)

</div>
