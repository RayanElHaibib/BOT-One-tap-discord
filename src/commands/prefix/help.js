const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');

// Emojis personnalisés ou centralisés (remplace les ID par les tiens si tu veux personnaliser)
const EMOJI_VOICE = '<:discotoolsxyzicon2:1393935031088582736>';
const EMOJI_BLACKLIST = '⛔';
const EMOJI_WHITELIST = '✅';
const EMOJI_COOWNERS = '🤝';
const EMOJI_ADD = '➕';
const EMOJI_REMOVE = '➖';
const EMOJI_LIST = '📋';
const EMOJI_CLEAR = '🧹';
const EMOJI_CHANNEL = '🔈';
const EMOJI_LIMIT = '👥';
const EMOJI_RESET = '♻️';
const EMOJI_INFO = 'ℹ️';
const EMOJI_OWNER = '👑';
const EMOJI_LOCK = '🔒';
const EMOJI_UNLOCK = '🔓';
const EMOJI_RENAME = '📝';
const EMOJI_SETTINGS = '⚙️';
const EMOJI_MUTE = '🔇';
const EMOJI_UNMUTE = '🔊';
const EMOJI_HIDE = '🙈';
const EMOJI_UNHIDE = '👁️';
const EMOJI_PERMIT = '✅';
const EMOJI_REJECT = '⛔';
const EMOJI_PERMITROLE = '🟢';
const EMOJI_REJECTROLE = '🔴';
const EMOJI_TLOCK = '💬';
const EMOJI_TUNLOCK = '💬';
const EMOJI_REQUEST = '📩';
const EMOJI_KICK = '👢';
const EMOJI_FM = '🔇';
const EMOJI_FUNM = '🔊';
const EMOJI_CLAIM = '🏆';
const EMOJI_TRANSFER = '👑';
const EMOJI_FEATURES = '✨';
const EMOJI_SETUP = '🛠️';
const EMOJI_ADMIN = '🛡️';
const EMOJI_LISTLINK = '🔗';
const EMOJI_STATUS = '📝';

// Pages de détail (créées une seule fois)
const detailPages = {
  commands: new EmbedBuilder()
    .setTitle(`${EMOJI_VOICE} Voice Channel Commands`)
    .setColor(0x5865F2)
    .setDescription([
      '**Manage your temporary voice channels with ease!**',
      '',
      `__**Channel Management:**__`,
      `${EMOJI_CHANNEL}  .v name <name>  — Rename your channel`,
      `${EMOJI_LIMIT}  .v limit <number>  — Limit users`,
      `${EMOJI_RESET}  .v reset  — Reset channel settings`,
      `${EMOJI_INFO}  .v vcinfo  — Channel info`,
      `${EMOJI_OWNER}  .v owner  — View owner`,
      `${EMOJI_STATUS}  .v status [emoji] [text]  — Set channel status`,
      `${EMOJI_CLEAR}  .v clear  — Kick all users`,
      '',
      `__**Access Control:**__`,
      `${EMOJI_LOCK}  .v lock  — Lock channel`,
      `${EMOJI_UNLOCK}  .v unlock  — Unlock channel`,
      `${EMOJI_HIDE}  .v hide  — Hide channel`,
      `${EMOJI_UNHIDE}  .v unhide  — Unhide channel`,
      `${EMOJI_PERMIT}  .v permit @user  — Permit user`,
      `${EMOJI_REJECT}  .v reject @user  — Reject user`,
      `${EMOJI_PERMITROLE}  .v permitrole @role  — Permit role`,
      `${EMOJI_REJECTROLE}  .v rejectrole @role  — Reject role`,
      `${EMOJI_TLOCK}  .v tlock  — Lock chat`,
      `${EMOJI_TUNLOCK}  .v tunlock  — Unlock chat`,
      `${EMOJI_REQUEST}  .v request  — Request access`,
      '',
      `__**User Management:**__`,
      `${EMOJI_KICK}  .v kick @user  — Kick user`,
      `${EMOJI_FM}  .v fm  — Mute all`,
      `${EMOJI_FUNM}  .v funm  — Unmute all`,
      `${EMOJI_CLAIM}  .v claim  — Claim ownership`,
      `${EMOJI_TRANSFER}  .v transfer @user  — Transfer ownership`,
      '',
      '⚡ Use `.v help <command>` for more details on each command.'
    ].join('\n'))
    .setFooter({ text: 'Rayina tab - Voice management | Use .v help commands' }),
  blacklist: new EmbedBuilder()
    .setTitle(`${EMOJI_BLACKLIST} Blacklist System`)
    .setColor(0xED4245)
    .setDescription([
      '**Block users from joining your voice channels!**',
      '',
      `${EMOJI_ADD}  
	n .v blacklist add @user  ou  .v bl add @user`,
      '> Add a user to your blacklist (they will be blocked from your future VCs).',
      '',
      `${EMOJI_REMOVE}  
	 .v blacklist remove @user  ou  .v bl remove @user`,
      '> Remove a user from your blacklist.',
      '',
      `${EMOJI_LIST}  
	 .v blacklist list  ou  .v bl list`,
      '> View your blacklist.',
      '',
      `${EMOJI_CLEAR}  
	 .v blacklist clear  ou  .v bl clear`,
      '> Clear your blacklist.',
      '',
      '⚠️ Blacklist applies to all temporary VCs you create.'
    ].join('\n'))
    .setFooter({ text: 'Rayina tab - Voice management | Use .v blacklist or .v bl' }),
  whitelist: new EmbedBuilder()
    .setTitle(`${EMOJI_WHITELIST} Whitelist System`)
    .setColor(0x57F287)
    .setDescription([
      '**Allow only trusted users to join your voice channels!**',
      '',
      `${EMOJI_ADD}  
	 .v whitelist add @user  ou  .v wl add @user`,
      '> Add a user to your whitelist (they will always be able to join your VCs).',
      '',
      `${EMOJI_REMOVE}  
	 .v whitelist remove @user  ou  .v wl remove @user`,
      '> Remove a user from your whitelist.',
      '',
      `${EMOJI_LIST}  
	 .v whitelist list  ou  .v wl list`,
      '> View your whitelist.',
      '',
      `${EMOJI_CLEAR}  
	 .v whitelist clear  ou  .v wl clear`,
      '> Clear your whitelist.',
      '',
      '⚠️ Whitelist applies to all temporary VCs you create.'
    ].join('\n'))
    .setFooter({ text: 'Rayina tab - Voice management | Use .v whitelist or .v wl' }),
  manager: new EmbedBuilder()
    .setTitle(`${EMOJI_COOWNERS} Manager (Co-Owner) System`)
    .setColor(0x5865F2)
    .setDescription([
      `**Easily share channel management with trusted users!**`,
      '',
      `${EMOJI_ADD} 												
` +
      '` .v manager add @user ` ou `.v manager add <ID>`\n' +
      '` .v man add @user ` ou `.v man add <ID>`',
      '> Add a user as manager (co-owner) of your voice channel.',
      '',
      `${EMOJI_REMOVE} 												
` +
      '` .v manager remove @user ` ou `.v manager remove <ID>`\n' +
      '` .v man remove @user ` ou `.v man remove <ID>`',
      '> Remove a user from your managers.',
      '',
      `${EMOJI_CLEAR} 												
` +
      '` .v manager clear ` ou `.v man clear`',
      '> Remove all managers from your channel.',
      '',
      `${EMOJI_LIST} 												
` +
      '` .v manager show ` ou `.v man show`',
      '> List all current managers (co-owners) of your channel.',
      '',
      '**Managers can:**',
      '- Manage the channel (rename, limit, kick, mute, etc.)',
      '- Help you moderate your voice room',
      '',
      '⚠️ Only the channel owner can manage the managers list.'
    ].join('\n'))
    .setFooter({ text: 'Rayina tab - Voice management | Use .v manager or .v man' }),
  features: new EmbedBuilder()
    .setTitle(`${EMOJI_FEATURES} Voice Channel Features`)
    .setColor(0xFEE75C)
    .setDescription([
      '**Enhance your voice experience with extra features!**',
      '',
      `${EMOJI_FEATURES}  .v activity on  — Enable activities`,
      `${EMOJI_FEATURES}  .v activity off  — Disable activities`,
      `${EMOJI_CAM = '<:cam:202020202020202020>'}  .v cam on  — Enable camera`,
      `${EMOJI_CAM}  .v cam off  — Disable camera`,
      `${EMOJI_STREAM = '<:stream:303030303030303030>'}  .v stream on  — Enable stream`,
      `${EMOJI_STREAM}  .v stream off  — Disable stream`,
      `${EMOJI_SB = '<:sb:404040404040404040>'}  .v sb on  — Enable soundboard`,
      `${EMOJI_SB}  .v sb off  — Disable soundboard`,
      '',
      '✨ Try these features in your voice channel!'
    ].join('\n'))
    .setFooter({ text: 'Rayina tab - Voice management | Use .v help features' }),
  setup: new EmbedBuilder()
    .setTitle(`${EMOJI_SETUP} Setup Commands`)
    .setColor(0x5865F2)
    .setDescription([
      '**Server administrators can configure the bot for your community.**',
      '',
      `${EMOJI_SETUP}  .v setup  — Start the setup process`,
      '',
      '⚙️ More setup options coming soon!'
    ].join('\n'))
    .setFooter({ text: 'Rayina tab - Voice management | Use .v help setup' }),
  admin: new EmbedBuilder()
    .setTitle(`${EMOJI_ADMIN} Admin Commands`)
    .setColor(0xED4245)
    .setDescription([
      '**Reserved for server administrators.**',
      '',
      `${EMOJI_ADMIN}  .v admin  — Admin panel (coming soon)`,
      '',
      '🔒 Only users with admin permissions can use these commands.'
    ].join('\n'))
    .setFooter({ text: 'Rayina tab - Voice management | Use .v help admin' })
};

// Mapping des alias pour les sous-commandes
const aliasMap = {
  commands: 'commands',
  bl: 'blacklist',
  blacklist: 'blacklist',
  wl: 'whitelist',
  whitelist: 'whitelist',
  'co-owners': 'manager',
  coowners: 'manager',
  manager: 'manager',
  setup: 'setup',
  admin: 'admin',
  features: 'features'
};

module.exports = {
  name: 'help',
  description: 'Show help menu for voice channel commands',
  usage: '.v help',
  async execute(message, args, client) {
    // Gestion des sous-commandes textuelles pour chaque catégorie (optimisée)
    if (args[0]) {
      const key = args[0].toLowerCase();
      const embedKey = aliasMap[key];
      if (embedKey && detailPages[embedKey]) {
        return message.reply({ embeds: [detailPages[embedKey]] });
      }
    }

    // Boutons pour les différentes catégories (constante)
    const row1 = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('commands')
        .setLabel('Commands')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('<:discotoolsxyzicon2:1393935031088582736>'),
      new ButtonBuilder()
        .setCustomId('features')
        .setLabel('Features')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('<:discotoolsxyzicon2:1393935031088582736>'),
      new ButtonBuilder()
        .setCustomId('blacklist')
        .setLabel('Blacklist')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('<:discotoolsxyzicon2:1393935031088582736>'),
      new ButtonBuilder()
        .setCustomId('whitelist')
        .setLabel('Whitelist')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('<:discotoolsxyzicon2:1393935031088582736>')
    );

    // Embed principal (constante)
    const serverName = message.guild.name;
    const mainEmbed = new EmbedBuilder()
      .setTitle(`Help Commands | ${serverName}`)
      .setDescription(
        `**We are thrilled to introduce our latest addition to the server, Serinas**\n\n` +
        `> My Prefix : .v\n\n` +
        `${EMOJI_VOICE} **・Voice Cmds**\n` +
        '<:arrow:1386053533400436776> ` .v help commands `\n\n' +
        `${EMOJI_BLACKLIST} **・BlackList Cmds**\n` +
        '<:arrow:1386053533400436776> ` .v help bl `\n\n' +
        `${EMOJI_WHITELIST} **・Whitelist Cmds**\n` +
        '<:arrow:1386053533400436776> ` .v help wl `\n\n' +
        `${EMOJI_COOWNERS} **・Manager (Co-Owner) Cmds**\n` +
        '<:arrow:1386053533400436776> ` .v help manager `\n\n' +
        `**Use:** \` .v help setup \` To See Setup Cmds\n\n` +
        `**Use:** \` .v help admin \` To See Admin Cmds\n\n` 
        //`${EMOJI_LISTLINK} **Links:** [Support](your_link) | [InviteBot](your_link) | [Vote](your_link)`
      )
      .setColor('#5865F2')
      .setFooter({ text: 'Rayina tab - Voice management' });

    await message.reply({
      embeds: [mainEmbed],
      components: [row1]
    }).then(reply => {
      // Création du collector pour les boutons
      const collector = reply.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: 300_000 // 5 minutes
      });

      collector.on('collect', async interaction => {
        if (interaction.user.id !== message.author.id) {
          return interaction.reply({
            content: '❌ Only the command author can use these buttons.',
            ephemeral: true
          });
        }

        const page = detailPages[interaction.customId];
        if (page) {
          await interaction.reply({
            embeds: [page],
            ephemeral: true
          });
        } else if (interaction.customId === 'help_main') {
          // Ancien code supprimé : retour au menu principal
        }
      });

      collector.on('end', async () => {
        try {
          // Ne rien faire à la fin du collector pour garder les boutons visibles
        } catch (_) {}
      });
    });
  }
};