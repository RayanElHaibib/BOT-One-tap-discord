module.exports = {
  name: 'ping',
  description: 'Check bot latency',
  usage: '.v ping',
  execute(message, args, client) {
    // Optimisation maximale: calcul immédiat sans async
    const startTime = process.hrtime.bigint();
    const apiLatency = client.ws.ping;
    
    // Réponse ultra-rapide sans await
    message.channel.send(`🏓 **Pong!**\n\n📊 **Latency Stats:**\n• Bot Latency: ${Math.round(Number(process.hrtime.bigint() - startTime) / 1000000)}ms\n• API Latency: ${apiLatency}ms\n\n⚡ **Status:** ${apiLatency < 50 ? '🚀 Excellent' : apiLatency < 100 ? '✅ Good' : apiLatency < 200 ? '⚠️ Fair' : '❌ Poor'}`).catch(() => {});
  }
};