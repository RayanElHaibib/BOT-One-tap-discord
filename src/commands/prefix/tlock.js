const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'tlock',
  description: 'Lock text chat in your voice channel (only you can speak)',
  usage: '.v tlock',
  async execute(message, args, client) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('❌ Error')
        .setDescription('💌 Join a voice channel first!')
        .setColor('#ED4245')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    const creatorId = await redis.get(`creator:${voiceChannel.id}`);
    if (creatorId !== message.author.id) {
      return message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('⛔ Permission Denied')
          .setDescription('😒 Only the channel owner can lock the VC chat!')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    try {
      // Deny @everyone, allow owner
      await voiceChannel.permissionOverwrites.edit(message.guild.roles.everyone, {
        SendMessages: false,
      });

      await voiceChannel.permissionOverwrites.edit(message.author.id, {
        SendMessages: true,
      });

      await redis.set(`tlock:${voiceChannel.id}`, '1');
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('🔒 Chat Locked')
          .setDescription('VC chat has been locked. Only you can send messages.')
          .setColor('#57F287')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    } catch (err) {
      console.error(err);
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('❌ Error')
          .setDescription('💀 Failed to lock VC chat.')
          .setColor('#ED4245')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }
  }
};
