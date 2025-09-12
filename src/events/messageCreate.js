const prefix = process.env.BOT_PREFIX || '.v';

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    // Early returns pour optimiser les performances
    if (message.author.bot) return;
    if (!message.content.startsWith(prefix)) return;

    // Parsing optimisé des arguments
    const args = message.content.slice(prefix.length).trim().split(/\s+/);
    const commandName = args.shift()?.toLowerCase();
    
    if (!commandName) return;

    // Lookup de commande optimisé
    const command = client.commands.prefix.get(commandName);
    if (!command) return;

    try {
      // Exécution avec timeout pour éviter les blocages
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Command timeout')), 10000)
      );
      
      await Promise.race([
        command.execute(message, args, client),
        timeoutPromise
      ]);
    } catch (error) {
      console.error(`[COMMAND] Error in ${commandName}:`, error);
      
      // Message d'erreur optimisé
      if (error.message === 'Command timeout') {
        message.reply('⚠️ Command took too long to execute!').catch(() => {});
      } else {
        message.reply('❌ There was an error executing that command!').catch(() => {});
      }
    }
  }
};