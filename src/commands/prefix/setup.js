const { getGuildConfig, updateGuildConfig, DEFAULT_CONFIG } = require('../../utils/configManager');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'setupdate',
  description: 'Met à jour le salon de création à partir de son ID (admin seulement)',
  usage: '.v setupdate <id_du_salon>',
  async execute(message, args, client) {
    if (!message.member.permissions.has('Administrator')) {
      return message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('⛔ Permission refusée')
          .setDescription('Seuls les administrateurs peuvent utiliser cette commande.')
          .setColor('#ED4245')
      ] });
    }
    const channelId = args[0];
    if (!channelId || !/^[0-9]+$/.test(channelId)) {
      return message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('❌ Usage')
          .setDescription('Utilisation : `.v setupdate <id_du_salon_vocal>`\nDonnez l\'ID d\'un salon vocal existant pour réparer le setup.')
          .setColor('#FEE75C')
      ] });
    }
    const channel = message.guild.channels.cache.get(channelId);
    if (!channel || channel.type !== 2) { // 2 = GuildVoice
      return message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('❌ Introuvable ou mauvais type')
          .setDescription('Aucun salon vocal trouvé avec cet ID. Donnez l\'ID d\'un salon vocal existant.')
          .setColor('#ED4245')
      ] });
    }
    const categoryId = channel.parentId;
    let config = await getGuildConfig(message.guild.id);
    if (!config) config = { ...DEFAULT_CONFIG };
    const newConfig = {
      ...config,
      createChannelId: channel.id,
      createChannelName: channel.name,
      tempChannelCategory: categoryId,
      tempChannelCategoryId: categoryId
    };
    await updateGuildConfig(message.guild.id, newConfig);
    return message.reply({ embeds: [
      new EmbedBuilder()
        .setTitle('✅ Setup réparé !')
        .setDescription(`Le salon de création est maintenant : <#${channel.id}>\nCatégorie : <#${categoryId}>\n\nLes utilisateurs peuvent à nouveau créer des vocaux temporaires en rejoignant ce salon.`)
        .setColor('#57F287')
    ] });
  },
  name: 'checksetup',
  description: 'Liste les serveurs où la config de salon de création est incomplète (admin)',
  usage: '.v checksetup',
  async execute(message, args, client) {
    if (!message.member.permissions.has('Administrator')) {
      return message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('⛔ Permission refusée')
          .setDescription('Seuls les administrateurs peuvent utiliser cette commande.')
          .setColor('#ED4245')
      ] });
    }
    let incomplete = [];
    for (const [guildId, guild] of client.guilds.cache) {
      const config = await getGuildConfig(guildId);
      if (!config.createChannelId || !config.tempChannelCategory) {
        incomplete.push({
          name: guild.name,
          id: guildId
        });
      }
    }
    if (incomplete.length === 0) {
      return message.reply({ embeds: [
        new EmbedBuilder()
          .setTitle('✅ Toutes les configs sont complètes !')
          .setColor('#57F287')
      ] });
    }
    let desc = incomplete.map(g => `• **${g.name}** (ID: \`${g.id}\`)`).join('\n');
    return message.reply({ embeds: [
      new EmbedBuilder()
        .setTitle('⚠️ Configs incomplètes')
        .setDescription(desc)
        .setColor('#FEE75C')
    ] });
  }
}; 