const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'tunlock',
  description: 'Unlock text chat in your voice channel',
  usage: '.v tunlock',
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
          .setDescription('😒 Only the channel owner can unlock the VC chat!')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    try {
      // Allow @everyone
      await voiceChannel.permissionOverwrites.edit(message.guild.roles.everyone, {
        SendMessages: true,
      });

      await redis.set(`tlock:${voiceChannel.id}`, '0');
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('🔓 Chat Unlocked')
          .setDescription('VC chat has been unlocked. Everyone can send messages now.')
          .setColor('#57F287')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    } catch (err) {
      console.error(err);
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('❌ Error')
          .setDescription('💀 Failed to unlock VC chat.')
          .setColor('#ED4245')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }
  }
};
