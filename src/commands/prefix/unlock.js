const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');


module.exports = {
  name: 'unlock',
  description: 'Unlock the channel (allow others to join)',
  usage: '.v unlock',
  async execute(message, args, client) {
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
          .setDescription('😒 Only the voice owner can do this!')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    const everyoneRole = message.guild.roles.everyone;
    const isLocked = await redis.get(`locked:${voiceChannel.id}`) === '1';

    if (isLocked) return message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('🔓 Already Unlocked')
        .setDescription('This channel is already unlocked.')
        .setColor('#FEE75C')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });
    try {
      await Promise.all([
        voiceChannel.permissionOverwrites.edit(everyoneRole, {
          Connect: true
        }),
        redis.set(`locked:${voiceChannel.id}`, '0')
      ]);
      const embed = new EmbedBuilder()
        .setTitle('⛔ Salon déverrouillé')
        .setDescription('Le salon vocal a bien été déverrouillé.')
        .setColor('#5865F2');
      message.channel.send({ embeds: [embed] });
    } catch (err) {
      console.error(err);
      message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('❌ Error')
          .setDescription('💀 Failed to unlock the channel.')
          .setColor('#ED4245')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }
  }
};
