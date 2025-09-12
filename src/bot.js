require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Configuration optimisée du client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  // Optimisations de performance
  ws: {
    properties: {
      browser: 'Discord iOS'
    }
  },
  // Réduction de la latence
  rest: {
    timeout: 15000,
    retries: 3
  }
});

// Collections optimisées
client.commands = {
  prefix: new Collection(),
  slash: new Collection()
};

// Cache pour les commandes fréquemment utilisées
const commandCache = new Map();

const ensureDirectoryExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    console.warn(`⚠️ Directory not found: ${dirPath}`)
    fs.mkdirSync(dirPath, { recursive: true })
    console.log(`📁 Created directory: ${dirPath}`)
    return false
  }
  return true
}

const loadEvents = () => {
  const eventsPath = path.join(__dirname, 'events')

  if (!ensureDirectoryExists(eventsPath)) return

  const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'))

  eventFiles.forEach(file => {
    try {
      const event = require(path.join(eventsPath, file))
      const executor = (...args) => {
        // Optimisation: exécution non-bloquante des events
        setImmediate(() => {
          event.execute(...args, client).catch(error => {
            console.error(`[EVENT] Error in ${event.name}:`, error);
          });
        });
      };
      
      event.once ? client.once(event.name, executor) : client.on(event.name, executor)
    } catch (error) {
      console.error(`[EVENT] Failed to load ${file}:`, error);
    }
  })
};

// Load commands with validation optimisée
const loadCommands = (type) => {
  const commandsPath = path.join(__dirname, 'commands', type);
  if (!ensureDirectoryExists(commandsPath)) return;

  try {
    const commandFiles = fs.readdirSync(commandsPath)
      .filter(file => file.endsWith('.js'));

    commandFiles.forEach(file => {
      try {
        const command = require(path.join(commandsPath, file));
        const key = type === 'slash' ? command.data?.name : command.name;
        
        if (!key) {
          console.warn(`[COMMAND] Skipping ${file} - no valid name`);
          return;
        }
        
        client.commands[type].set(key, command);

        // Cache pour les commandes fréquentes
        if (type === 'prefix' && ['ping', 'help', 'status'].includes(key)) {
          commandCache.set(key, command);
        }

        // Ajout : enregistrer aussi les aliases
        if (command.aliases && Array.isArray(command.aliases)) {
          for (const alias of command.aliases) {
            client.commands[type].set(alias, command);
          }
        }
      } catch (error) {
        console.error(`[COMMAND] Failed to load ${file}:`, error);
      }
    });
  } catch (error) {
    console.error(`[COMMAND] Error loading ${type} commands:`, error);
  }
};

const initialize = async () => {
  try {
    // Create necessary directories if missing
    ensureDirectoryExists(path.join(__dirname, 'commands'));
    ensureDirectoryExists(path.join(__dirname, 'events'));
    
    // Chargement optimisé
    loadEvents();
    ['prefix', 'slash'].forEach(loadCommands);
    
    // Login avec timeout
    const loginPromise = client.login(process.env.TOKEN);
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Login timeout')), 30000)
    );
    
    await Promise.race([loginPromise, timeoutPromise]);
    console.log('S - init')
  } catch (error) {
    console.error('F - init');
    console.log(error)
    process.exit(1);
  }
};

initialize();