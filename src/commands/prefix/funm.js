const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'funm',
  description: 'Unmute all users in your voice channel',
  usage: '.v funm',
  async execute(message, args, client) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Error').setDescription('💌 Join a voice channel first!').setColor('#5865F2').setFooter({ text: 'OneTab - Voice management' })] });

    // Verify ownership
    const creatorId = await redis.get(`creator:${voiceChannel.id}`);
    if (creatorId !== message.author.id) {
      return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Error').setDescription('😒 Only the channel owner can use this command!').setColor('#5865F2').setFooter({ text: 'OneTab - Voice management' })] });
    }

    // Remove mutes from all members
    const promises = voiceChannel.members.map(member => {
      return member.voice.setMute(false);
    });

    await Promise.all(promises);
    message.channel.send({ embeds: [new EmbedBuilder().setTitle('All unmuted').setDescription('🔊 All users in the channel have been unmuted').setColor('#5865F2').setFooter({ text: 'OneTab - Voice management' })] });
    
    // Clear mute state
    await redis.del(`mute_state:${voiceChannel.id}`);
  }
};