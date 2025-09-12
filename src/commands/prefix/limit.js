const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'limit',
  description: 'Set user limit for your voice channel',
  usage: '.v limit <number>',
  async execute(message, args, client) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('❌ Error')
        .setDescription('💌 You must join a voice channel first!')
        .setColor('#ED4245')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    // Validate input
    const limit = parseInt(args[0]);
    if (isNaN(limit)) return message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('ℹ️ Usage')
        .setDescription('Usage: `.v limit <number>`')
        .setColor('#FEE75C')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });
    if (limit < 0 || limit > 99) {
      return message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('❌ Error')
          .setDescription('😑 Limit must be between 0-99 (0 = no limit)')
          .setColor('#ED4245')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    // Set limit and store in Redis
    await Promise.all([
      voiceChannel.setUserLimit(limit),
      redis.set(`limit:${voiceChannel.id}`, limit)
    ]);

    message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('✅ Limit Set')
        .setDescription(`User limit set to **${limit === 0 ? 'unlimited' : limit}**.`)
        .setColor('#57F287')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });
  }
};