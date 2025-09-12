const { redis } = require('../../redisClient');
const { execute } = require('./claim');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'name',
  description: 'Change your voice channel name',
  usage: '.v name <new-name>',
  async execute(message, args, client) {
    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) {
      return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Erreur').setDescription('💌 Join a voice channel first!').setColor('#5865F2').setFooter({ text: 'OneTab - Gestion vocale' })] });
    }

    // Verify ownership
    const creatorId = await redis.get(`creator:${voiceChannel.id}`);
    if (creatorId !== message.author.id) {
      return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Erreur').setDescription('😒 Only the channel owner can rename it!').setColor('#5865F2').setFooter({ text: 'OneTab - Gestion vocale' })] });
    }

    // Check cooldown (1 minute)
    const cooldownKey = `rename_cooldown:${voiceChannel.id}:${creatorId}`;
    const cooldown = await redis.get(cooldownKey);
    if (cooldown) {
      return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Cooldown').setDescription('⏳ You can rename your channel only once every 60 seconds. Please wait.').setColor('#5865F2').setFooter({ text: 'OneTab - Gestion vocale' })] });
    }

    // Validate new name
    const newName = args.join(' ').trim();
    if (!newName) return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Usage').setDescription('ℹ️ Usage: `.v name <new-name>`').setColor('#5865F2').setFooter({ text: 'OneTab - Gestion vocale' })] });
    if (newName.length > 100) {
      return message.channel.send({ embeds: [new EmbedBuilder().setTitle('Erreur').setDescription('😑 Name must be under 100 characters!').setColor('#5865F2').setFooter({ text: 'OneTab - Gestion vocale' })] });
    }

    try {
      // Rename channel
      await voiceChannel.setName(newName);

      // Set cooldown with 60 seconds expiry
      await redis.set(cooldownKey, '1', 'EX', 60);

      message.channel.send({ embeds: [new EmbedBuilder().setTitle('Nom changé').setDescription(`✅ Channel renamed to: ${newName}`).setColor('#5865F2').setFooter({ text: 'OneTab - Gestion vocale' })] });
    } catch (error) {
      console.error(error);
      message.channel.send({ embeds: [new EmbedBuilder().setTitle('Erreur').setDescription('💀 Failed to rename channel!').setColor('#ED4245').setFooter({ text: 'OneTab - Gestion vocale' })] });
    }
  }
};


