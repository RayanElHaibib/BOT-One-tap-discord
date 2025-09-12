const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'owner',
  description: 'Check current voice channel owner',
  usage: '.v owner',
  async execute(message, args, client) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.reply({ embeds: [
      new EmbedBuilder()
        .setTitle('❌ Error')
        .setDescription('💌 You must join a voice channel first!')
        .setColor('#ED4245')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    // Get owner from Redis
    const ownerId = await redis.get(`creator:${voiceChannel.id}`);
    if (!ownerId) return message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('ℹ️ Info')
        .setDescription('ℹ️ This channel has no registered owner.')
        .setColor('#FEE75C')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    // Fetch owner details
    try {
      const owner = await message.guild.members.fetch(ownerId);
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('👑 Channel Owner')
          .setDescription(`Channel owner: **${owner.displayName}**`)
          .setColor('#5865F2')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    } catch {
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('ℹ️ Info')
          .setDescription('Original owner left the server.')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }
  }
};