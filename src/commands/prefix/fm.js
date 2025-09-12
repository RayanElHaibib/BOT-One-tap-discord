const { redis } = require('../../redisClient');
const { PermissionsBitField } = require('discord.js');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'fm',
  description: 'Silence all users in your voice channel',
  usage: '.v fm',
  async execute(message, args, client) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Error').setDescription('💌 Join a voice channel first!').setColor('#5865F2').setFooter({ text: 'OneTab - Voice management' })] });

    // Verify ownership
    const creatorId = await redis.get(`creator:${voiceChannel.id}`);
    if (creatorId !== message.author.id) {
      return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Error').setDescription('😒 Only the channel owner can use this command!').setColor('#5865F2').setFooter({ text: 'OneTab - Voice management' })] });
    }

    // Apply mute to all members
    const promises = voiceChannel.members.map(member => {
      if (member.id === message.author.id) return; // Skip self
      return member.voice.setMute(true);
    });

    await Promise.all(promises);
    message.channel.send({ embeds: [new EmbedBuilder().setTitle('All muted').setDescription('🔇 All users in the channel have been muted').setColor('#5865F2').setFooter({ text: 'OneTab - Voice management' })] });
    
    // Store mute state in Redis
    await redis.set(`mute_state:${voiceChannel.id}`, '1');
  }
};