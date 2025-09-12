const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'clear',
  description: 'Kick all users from your current voice channel',
  usage: '.v clear',
  async execute(message) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.reply({ embeds: [
      new EmbedBuilder()
        .setTitle('❌ Error')
        .setDescription('💌 You must join a voice channel first!')
        .setColor('#ED4245')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    // Check ownership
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

    // Kick all users (except the invoker)
    const membersToKick = voiceChannel.members.filter(m => m.id !== message.author.id);
    if (membersToKick.size === 0) return message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('ℹ️ Info')
        .setDescription('No one to kick from the channel.')
        .setColor('#FEE75C')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    try {
      for (const [memberId, member] of membersToKick) {
        await member.voice.disconnect('🤣 Channel cleared by owner');
      }

      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('✅ Channel Cleared')
          .setDescription(`Cleared ${membersToKick.size} user(s) from the voice channel.`)
          .setColor('#57F287')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    } catch (err) {
      console.error(err);
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('❌ Error')
          .setDescription('💀 Failed to clear the voice channel.')
          .setColor('#ED4245')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }
  }
};
