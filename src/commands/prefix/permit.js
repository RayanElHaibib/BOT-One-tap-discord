const { redis } = require('../../redisClient');
const { PermissionFlagsBits, EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'permit',
  description: 'Allow specific users to join locked channel',
  usage: '.v permit @user1 @user2 ou .v permit <ID1> <ID2>',
  async execute(message, args, client) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('❌ Error')
        .setDescription('💌 Join a voice channel first!')
        .setColor('#ED4245')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    // Verify ownership
    const creatorId = await redis.get(`creator:${voiceChannel.id}`);
    if (creatorId !== message.author.id) {
      return message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('⛔ Permission Denied')
          .setDescription('😒 Only the channel owner can permit users!')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    // Check mentions and IDs
    const mentions = message.mentions.members;
    const userIds = args.filter(arg => !arg.startsWith('<@') && /^\d+$/.test(arg));
    
    if (mentions.size === 0 && userIds.length === 0) {
      return message.channel.send({ embeds: [
        new EmbedBuilder()
          .setTitle('ℹ️ Usage')
          .setDescription('Usage: `.v permit @user1 @user2` or `.v permit <ID1> <ID2>`')
          .setColor('#FEE75C')
          .setFooter({ text: 'OneTab - Voice management' })
      ] });
    }

    // Collect all users to permit
    const usersToPermit = new Set();
    
    // Add mentioned users
    mentions.forEach(user => usersToPermit.add(user));
    
    // Add users by ID
    for (const userId of userIds) {
      try {
        const user = await message.guild.members.fetch(userId);
        usersToPermit.add(user);
      } catch (error) {
        console.error(`Failed to fetch user ${userId}:`, error);
      }
    }

    if (usersToPermit.size === 0) {
      return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Error').setDescription('ℹ️ No valid users found. Usage: `.v permit @user1 @user2` or `.v permit <ID1> <ID2>`').setColor('#ED4245').setFooter({ text: 'OneTab - Voice management' })] });
    }

    // Add permissions for each user
    const results = await Promise.allSettled(
      Array.from(usersToPermit).map(user => 
        voiceChannel.permissionOverwrites.edit(user, {
          Connect: true
        })
      )
    );

    const successCount = results.filter(r => r.status === 'fulfilled').length;
    message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('✅ Permitted')
        .setDescription(`Permitted ${usersToPermit.size} user(s) to join the channel!`)
        .setColor('#57F287')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });
  }
};