const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'manager',
  aliases: ['man'],
  description: 'Manage your voice channel managers (co-owners)',
  usage: '.v manager <add|remove|clear|show> [@user or ID]',
  async execute(message, args, client) {
    const sub = args[0]?.toLowerCase();
    const userMention = message.mentions.users.first();
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) {
      return message.reply('💌 Join a voice channel first!');
    }

    // Vérifier que l'utilisateur est le propriétaire du salon
    const creatorId = await redis.get(`creator:${voiceChannel.id}`);
    if (creatorId !== message.author.id) {
      return message.reply('😒 Only the channel owner can manage managers!');
    }

    const key = `vc:managers:${voiceChannel.id}`;

    if (sub === 'add') {
      let targetId = userMention?.id;
      if (!targetId && args[1]) {
        targetId = args[1];
        if (!/^[0-9]+$/.test(targetId)) {
          return message.reply('🤦‍♂️ You must mention a user or provide their ID.');
        }
      }
      if (!targetId) return message.reply('🤦‍♂️ You must mention a user or provide their ID.');
      if (targetId === message.author.id) return message.reply('🤨 You can\'t add yourself as manager.');
      const isManager = await redis.sismember(key, targetId);
      if (isManager) return message.reply(`⚠️ <@${targetId}> is already a manager.`);
      await redis.sadd(key, targetId);
      // Donner les permissions de gestion
      try {
        await voiceChannel.permissionOverwrites.edit(targetId, {
          ManageChannels: true,
          MoveMembers: true,
          Connect: true,
          ViewChannel: true
        });
      } catch (err) {
        console.error('Failed to grant manager permissions:', err);
      }
      return message.reply(`👥 <@${targetId}> is now a manager (co-owner) of this channel.`);
    }

    if (sub === 'remove') {
      let targetId = userMention?.id;
      if (!targetId && args[1]) {
        targetId = args[1];
        if (!/^[0-9]+$/.test(targetId)) {
          return message.reply('🤦‍♂️ You must mention a user or provide their ID.');
        }
      }
      if (!targetId) return message.reply('🤦‍♂️ You must mention a user or provide their ID.');
      const isManager = await redis.sismember(key, targetId);
      if (!isManager) return message.reply(`⚠️ <@${targetId}> is not a manager.`);
      await redis.srem(key, targetId);
      // Retirer les permissions de gestion
      try {
        await voiceChannel.permissionOverwrites.edit(targetId, {
          ManageChannels: false,
          MoveMembers: false
        });
      } catch (err) {
        console.error('Failed to remove manager permissions:', err);
      }
      return message.reply(`🗑️ <@${targetId}> is no longer a manager of this channel.`);
    }

    if (sub === 'clear') {
      const managers = await redis.smembers(key);
      if (!managers || managers.length === 0) {
        return message.reply('ℹ️ No managers to clear.');
      }
      await redis.del(key);
      // Retirer les permissions à tous
      for (const managerId of managers) {
        try {
          await voiceChannel.permissionOverwrites.edit(managerId, {
            ManageChannels: false,
            MoveMembers: false
          });
        } catch (err) {
          console.error('Failed to remove manager permissions:', err);
        }
      }
      return message.reply('🧹 All managers have been removed from this channel.');
    }

    if (sub === 'show') {
      const managers = await redis.smembers(key);
      if (!managers || managers.length === 0) {
        return message.reply({ embeds: [
          new EmbedBuilder()
            .setTitle('ℹ️ No Managers')
            .setDescription('No managers set for this channel.')
            .setColor('#FEE75C')
            .setFooter({ text: 'OneTab - Voice management' })
        ] });
      }
      const mentions = managers.map(id => `<@${id}>`).join(', ');
      const embed = new EmbedBuilder()
        .setTitle('👥 Channel Managers')
        .setDescription(mentions)
        .setColor('#5865F2')
        .setFooter({ text: 'OneTab - Voice management' });
      return message.reply({ embeds: [embed] });
    }

    // Si aucune sous-commande valide
    return message.reply('ℹ️ Usage: `.v manager <add|remove|clear|show> [@user or ID]`');
  }
}; 