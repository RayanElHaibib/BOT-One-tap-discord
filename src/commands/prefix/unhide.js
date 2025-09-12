const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'unhide',
  description: 'Make your voice channel visible',
  usage: '.v unhide',
  async execute(message) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.reply({ embeds: [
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
          .setDescription('😒 Only the channel owner can use this command!')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    const isHidden = await redis.get(`hidden_state:${voiceChannel.id}`) === '1';
    if (!isHidden) {
      return message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('👁️ Already Visible')
          .setDescription('This channel is already visible to everyone.')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }
    const everyoneRole = message.guild.roles.everyone;
    try {
      await Promise.all([
        voiceChannel.permissionOverwrites.edit(everyoneRole, {
          ViewChannel: true,
          Connect: true
        }),
        redis.set(`hidden_state:${voiceChannel.id}`, '0')
      ]);
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('👁️ Channel Visible')
          .setDescription('Channel is now visible to everyone.')
          .setColor('#57F287')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    } catch (err) {
      console.error(err);
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('❌ Error')
          .setDescription('💀 Failed to unhide the channel.')
          .setColor('#ED4245')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }
  }
};
