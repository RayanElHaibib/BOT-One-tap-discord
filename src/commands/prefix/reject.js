const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'reject',
  description: 'Deny a user access to your voice channel',
  usage: '.v reject @user ou .v reject <ID>',
  async execute(message, args, client) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.reply({ embeds: [
      new EmbedBuilder()
        .setTitle('❌ Error')
        .setDescription('💌 Join a voice channel first!')
        .setColor('#ED4245')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    // Verify ownership
    const creatorId = await redis.get(`creator:${voiceChannel.id}`);
    if (creatorId !== message.author.id) {
      return message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('⛔ Permission Denied')
          .setDescription('😒 Only the channel owner can reject users!')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    // Check user mention or ID
    let user = message.mentions.members.first();
    if (!user && args[0]) {
      // Try to fetch user by ID
      try {
        const userId = args[0];
        user = await message.guild.members.fetch(userId);
      } catch (error) {
        return message.reply({ embeds: [
          new EmbedBuilder()
            .setTitle('ℹ️ Usage')
            .setDescription('Usage: `.v reject @user` or `.v reject <ID>`')
            .setColor('#FEE75C')
            .setFooter({ text: 'OneTab - Voice management' })
        ] });
      }
    }
    
    if (!user) return message.reply({ embeds: [
      new EmbedBuilder()
        .setTitle('ℹ️ Usage')
        .setDescription('Usage: `.v reject @user` or `.v reject <ID>`')
        .setColor('#FEE75C')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    // Disconnect if currently in channel
    if (user.voice.channelId === voiceChannel.id) {
      await user.voice.disconnect('Rejected by owner');
    }

    // Set deny permissions
    try {
      await voiceChannel.permissionOverwrites.edit(user, {
        Connect: false,
        ViewChannel: true
      });
      
      // Store rejected user in Redis
      await redis.sadd(`rejected_users:${voiceChannel.id}`, user.id);
      message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('😶‍🌫️ Rejected')
          .setDescription(`Denied access to ${user.displayName}`)
          .setColor('#ED4245')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    } catch (error) {
      console.error(error);
      message.reply('💀 Failed to reject user!');
    }
  }
};