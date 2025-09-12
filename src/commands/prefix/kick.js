const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'kick',
  description: 'Kick a user from your voice channel',
  usage: '.v kick @user ou .v kick <ID>',
  async execute(message, args, client) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.reply({ embeds: [
      new EmbedBuilder()
        .setTitle('❌ Error')
        .setDescription('💌 You must join a voice channel first!')
        .setColor('#ED4245')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    // Verify ownership
    const creatorId = await redis.get(`creator:${voiceChannel.id}`);
    if (creatorId !== message.author.id) {
      return message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('⛔ Permission Denied')
          .setDescription('😒 Only the channel owner can kick users!')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    // Find target user (mention or ID)
    let target = message.mentions.members.first();
    if (!target && args[0]) {
      // Try to fetch user by ID
      try {
        const userId = args[0];
        target = await message.guild.members.fetch(userId);
      } catch (error) {
        return message.reply({ embeds: [
          new EmbedBuilder()
            .setTitle('ℹ️ Usage')
            .setDescription('Usage: `.v kick @username` or `.v kick <ID>`')
            .setColor('#FEE75C')
            .setFooter({ text: 'OneTab - Voice management' })
        ] });
      }
    }
    
    if (!target) return message.reply({ embeds: [
      new EmbedBuilder()
        .setTitle('ℹ️ Usage')
        .setDescription('Usage: `.v kick @username` or `.v kick <ID>`')
        .setColor('#FEE75C')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    // Can't kick yourself
    if (target.id === message.author.id) {
      return message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('🤣 Self Kick')
          .setDescription('You cannot kick yourself!')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    // Can't kick other owners
    const targetIsOwner = await redis.get(`creator:${voiceChannel.id}`) === target.id;
    if (targetIsOwner) {
      return message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('👍 Owner Kick')
          .setDescription('You cannot kick another owner!')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    // Execute kick
    if (target.voice.channelId === voiceChannel.id) {
      await target.voice.disconnect('Kicked by channel owner');
      message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('✅ User Kicked')
          .setDescription(`Successfully kicked ${target.displayName}`)
          .setColor('#57F287')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    } else {
      message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('💀 Not in Channel')
          .setDescription('That user is not in your voice channel!')
          .setColor('#ED4245')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }
  }
};