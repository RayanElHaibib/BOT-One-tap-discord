const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'claim',
  description: 'Take ownership of current voice channel',
  usage: '.v claim',
  async execute(message) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.reply({ embeds: [
      new EmbedBuilder()
        .setTitle('❌ Error')
        .setDescription('⚠️ You must join a voice channel first!')
        .setColor('#ED4245')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });

    const currentOwnerId = await redis.get(`creator:${voiceChannel.id}`);

    // If there is an owner, check if they're still in the VC
    if (currentOwnerId) {
      const ownerStillInside = voiceChannel.members.has(currentOwnerId);
      if (ownerStillInside) {
        return message.channel.send({ embeds: [
          new EmbedBuilder()
            .setTitle('⛔ Permission Denied')
            .setDescription('⚠️ This channel already has an active owner!')
            .setColor('#FEE75C')
            .setFooter({ text: 'OneTab - Voice management' })
        ] });
      }
    }

    // Assign ownership
    await redis.set(`creator:${voiceChannel.id}`, message.author.id);
    await redis.expire(`creator:${voiceChannel.id}`, 86400); // 24h TTL

    // Grant owner permissions
    await voiceChannel.permissionOverwrites.edit(message.author.id, {
      ManageChannels: true,
      MoveMembers: true,
      Connect: true,
      ViewChannel: true
    });

    message.channel.send({ embeds: [
      new EmbedBuilder()
        .setTitle('👑 Owner')
        .setDescription('✅ You are now the owner of this voice channel!')
        .setColor('#57F287')
        .setFooter({ text: 'OneTab - Voice management' })
    ] });
  }
};


























