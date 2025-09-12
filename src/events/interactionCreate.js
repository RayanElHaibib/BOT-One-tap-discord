const { getChannelOwner } = require('../utils/voiceHelper');
const { 
  PermissionFlagsBits, 
  EmbedBuilder, 
  ModalBuilder, 
  TextInputBuilder, 
  TextInputStyle, 
  ActionRowBuilder 
} = require('discord.js');
const { redis } = require('../redisClient');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client) {
        // Gestion des commandes slash existantes
        if (interaction.isChatInputCommand()) {
            const command = client.commands.slash.get(interaction.commandName);
            if (!command) return;
            try {
                await command.execute(interaction);
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: 'There was an error executing that command.', ephemeral: true });
            }
            return;
        }

        // === Gestion des boutons de gestion de salon vocal ===
        if (interaction.isButton() && interaction.customId.startsWith('vc_')) {
            // Format: vc_action_channelId
            const parts = interaction.customId.split('_');
            const action = parts[1]; // lock, unlock, etc.
            const channelId = parts[2]; // ID du salon
            
            console.log(`[BUTTON] Action: ${action}, Channel: ${channelId}`);

            const channel = interaction.guild.channels.cache.get(channelId);
            if (!channel) {
              const embed = new EmbedBuilder()
                .setTitle('❌ Channel not found')
                .setDescription('The voice channel no longer exists.')
                .setColor('#ED4245')
                .setFooter({ text: 'OneTab - Voice management' });
              return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            // Pour tous les boutons SAUF 'transfer', on vérifie que l'utilisateur est owner
            if (action !== 'transfer') {
              const ownerId = await redis.get(`creator:${channelId}`);
              if (!ownerId || ownerId !== interaction.user.id) {
                const embed = new EmbedBuilder()
                  .setTitle('❌ Access denied')
                  .setDescription('Only the channel owner can use these buttons.')
                  .setColor('#ED4245')
                  .setFooter({ text: 'OneTab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }
            }

            switch (action) {
              case 'lock': {
                const isLocked = await redis.get(`locked:${channelId}`) === '1';
                if (isLocked) {
                  const embed = new EmbedBuilder()
                    .setTitle('🔒 Channel already locked')
                    .setDescription('This channel is already locked.')
                    .setColor('#5865F2')
                    .setFooter({ text: 'OneTab - Voice management' });
                  return interaction.reply({ embeds: [embed], ephemeral: true });
                }

                await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                  Connect: false
                });
                await redis.set(`locked:${channelId}`, '1');

                const embed = new EmbedBuilder()
                  .setTitle('🔒 Channel locked')
                  .setDescription('The channel has been locked successfully.')
                  .setColor('#5865F2')
                  .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              case 'unlock': {
                const isLocked = await redis.get(`locked:${channelId}`) === '1';
                if (!isLocked) {
                  const embed = new EmbedBuilder()
                    .setTitle('🔓 Channel already unlocked')
                    .setDescription('This channel is not locked.')
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                  return interaction.reply({ embeds: [embed], ephemeral: true });
                }

                await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                  Connect: null
                });
                await redis.del(`locked:${channelId}`);

                const embed = new EmbedBuilder()
                  .setTitle('🔓 Channel unlocked')
                  .setDescription('The channel has been unlocked successfully.')
                  .setColor('#5865F2')
                  .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              case 'rename': {
                const modal = new ModalBuilder()
                  .setCustomId(`rename_modal_${channelId}`)
                  .setTitle('Rename Channel');

                const nameInput = new TextInputBuilder()
                  .setCustomId('new_name')
                  .setLabel('New channel name')
                  .setStyle(TextInputStyle.Short)
                  .setRequired(true)
                  .setMaxLength(100);

                const firstActionRow = new ActionRowBuilder().addComponents(nameInput);
                modal.addComponents(firstActionRow);

                return interaction.showModal(modal);
              }

              case 'transfer': {
                // Logique similaire à .v claim
                const currentOwnerId = await redis.get(`creator:${channelId}`);
                // Si il y a un owner et qu'il est encore dans le salon, refuse
                if (currentOwnerId && channel.members.has(currentOwnerId)) {
                  const embed = new EmbedBuilder()
                    .setTitle('⛔ Permission Denied')
                    .setDescription('😒 This channel already has an active owner!')
                    .setColor('#FEE75C')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                  return interaction.reply({ embeds: [embed], ephemeral: true });
                }
                // Sinon, assigne l'ownership à l'utilisateur
                await redis.set(`creator:${channelId}`, interaction.user.id);
                await channel.permissionOverwrites.edit(interaction.user.id, {
                  ManageChannels: true,
                  MoveMembers: true,
                  Connect: true,
                  ViewChannel: true
                });
                const embed = new EmbedBuilder()
                  .setTitle('✅ Ownership claimed')
                  .setDescription('You are now the owner of this channel!')
                  .setColor('#57F287')
                  .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              case 'kick': {
                const modal = new ModalBuilder()
                  .setCustomId(`kick_modal_${channelId}`)
                  .setTitle('Kick a User');

                const userIdInput = new TextInputBuilder()
                  .setCustomId('user_id')
                  .setLabel('User ID to kick')
                  .setStyle(TextInputStyle.Short)
                  .setRequired(true)
                  .setPlaceholder('123456789012345678');

                const firstActionRow = new ActionRowBuilder().addComponents(userIdInput);
                modal.addComponents(firstActionRow);

                return interaction.showModal(modal);
              }

              case 'mute': {
                const members = channel.members.filter(m => !m.user.bot);
                let mutedCount = 0;

                for (const [_, member] of members) {
                  try {
                    await member.voice.setMute(true);
                    mutedCount++;
                  } catch (error) {
                    console.error(`Failed to mute ${member.user.tag}:`, error);
                  }
                }

                const embed = new EmbedBuilder()
                  .setTitle('🔇 Users Muted')
                  .setDescription(`${mutedCount} user(s) have been muted.`)
                  .setColor('#5865F2')
                  .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              case 'unmute': {
                const members = channel.members.filter(m => !m.user.bot);
                let unmutedCount = 0;

                for (const [_, member] of members) {
                  try {
                    await member.voice.setMute(false);
                    unmutedCount++;
                  } catch (error) {
                    console.error(`Failed to unmute ${member.user.tag}:`, error);
                  }
                }

                const embed = new EmbedBuilder()
                  .setTitle('🔊 Users Unmuted')
                  .setDescription(`${unmutedCount} user(s) have been unmuted.`)
                  .setColor('#5865F2')
                  .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              case 'limit': {
                const modal = new ModalBuilder()
                  .setCustomId(`limit_modal_${channelId}`)
                  .setTitle('Set User Limit');

                const limitInput = new TextInputBuilder()
                  .setCustomId('user_limit')
                  .setLabel('User limit (0-99)')
                  .setStyle(TextInputStyle.Short)
                  .setRequired(true)
                  .setPlaceholder('10');

                const firstActionRow = new ActionRowBuilder().addComponents(limitInput);
                modal.addComponents(firstActionRow);

                return interaction.showModal(modal);
              }

              case 'hide': {
                await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                  ViewChannel: false
                });
                await redis.set(`hidden:${channelId}`, '1');

                const embed = new EmbedBuilder()
                  .setTitle('🙈 Channel Hidden')
                  .setDescription('The channel is now hidden.')
                  .setColor('#5865F2')
                  .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              case 'unhide': {
                await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                  ViewChannel: null
                });
                await redis.del(`hidden:${channelId}`);

                const embed = new EmbedBuilder()
                  .setTitle('👁️ Channel Visible')
                  .setDescription('The channel is now visible.')
                  .setColor('#5865F2')
                  .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              case 'reset': {
                await channel.permissionOverwrites.set([]);
                await redis.del(`locked:${channelId}`, `hidden:${channelId}`, `limit:${channelId}`);

                const embed = new EmbedBuilder()
                  .setTitle('♻️ Channel Reset')
                  .setDescription('All permissions have been reset.')
                  .setColor('#5865F2')
                  .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              case 'sb': {
                const isEnabled = await redis.get(`soundboard:${channelId}`) === '1';
                if (isEnabled) {
                  // Disable soundboard
                  await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                    UseSoundboard: false
                  });
                  await redis.del(`soundboard:${channelId}`);
                  const embed = new EmbedBuilder()
                    .setTitle('🎵 Soundboard Disabled')
                    .setDescription('The soundboard has been disabled.')
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                  return interaction.reply({ embeds: [embed], ephemeral: true });
                } else {
                  // Enable soundboard
                  await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                    UseSoundboard: true
                  });
                  await redis.set(`soundboard:${channelId}`, '1');
                  const embed = new EmbedBuilder()
                    .setTitle('🎵 Soundboard Enabled')
                    .setDescription('The soundboard has been enabled.')
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                  return interaction.reply({ embeds: [embed], ephemeral: true });
                }
              }

              case 'cam': {
                const isEnabled = await redis.get(`camera:${channelId}`) === '1';
                if (isEnabled) {
                  await redis.del(`camera:${channelId}`);
                  const embed = new EmbedBuilder()
                    .setTitle('📷 Camera Disabled')
                    .setDescription('Camera has been disabled.')
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                  return interaction.reply({ embeds: [embed], ephemeral: true });
                } else {
                  await redis.set(`camera:${channelId}`, '1');
                  const embed = new EmbedBuilder()
                    .setTitle('📷 Camera Enabled')
                    .setDescription('Camera has been enabled.')
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                  return interaction.reply({ embeds: [embed], ephemeral: true });
                }
              }

              case 'clear': {
                const members = channel.members.filter(m => !m.user.bot && m.id !== interaction.user.id);
                let kickedCount = 0;

                for (const [_, member] of members) {
                  try {
                    await member.voice.disconnect();
                    kickedCount++;
                  } catch (error) {
                    console.error(`Failed to kick ${member.user.tag}:`, error);
                  }
                }

                const embed = new EmbedBuilder()
                  .setTitle('🧹 Channel Cleared')
                  .setDescription(`${kickedCount} user(s) have been kicked from the channel.`)
                  .setColor('#5865F2')
                  .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              case 'status': {
                // Vérifier si un statut existe déjà
                const existingStatus = await redis.get(`status:${channelId}`);
                if (existingStatus) {
                  await redis.del(`status:${channelId}`);
                  const originalNameKey = `original_name:${channelId}`;
                  const originalName = await redis.get(originalNameKey);
                  if (originalName) {
                    await channel.setName(originalName);
                    console.log(`[BUTTON STATUS] Status cleared and original name restored for channel ${channelId}`);
                  } else {
                    console.log(`[BUTTON STATUS] Status cleared but original name not found for channel ${channelId}`);
                  }
                  const embed = new EmbedBuilder()
                    .setTitle('🧹 Status Cleared')
                    .setDescription('The channel status has been cleared and the original name restored.')
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                  return interaction.reply({ embeds: [embed], ephemeral: true });
                }
                // Sinon, ouvrir le modal pour définir un statut
                const modal = new ModalBuilder()
                  .setCustomId(`status_modal_${channelId}`)
                  .setTitle('Set Channel Status');

                const statusInput = new TextInputBuilder()
                  .setCustomId('status_text')
                  .setLabel('Channel status (emoji + text)')
                  .setStyle(TextInputStyle.Paragraph)
                  .setRequired(true)
                  .setPlaceholder('Example: 🎮 Gaming or just Gaming')
                  .setMaxLength(100);

                const firstActionRow = new ActionRowBuilder().addComponents(statusInput);
                modal.addComponents(firstActionRow);

                console.log(`[BUTTON STATUS] Opening modal to set status for channel ${channelId}`);
                return interaction.showModal(modal);
              }

              case 'settings': {
                const status = await redis.get(`status:${channelId}`) || 'None';
                const limit = channel.userLimit || 'Unlimited';
                const locked = (await redis.get(`locked:${channelId}`)) === '1' ? 'Yes' : 'No';
                const user = interaction.user;
                const embed = new EmbedBuilder()
                  .setTitle('⚙️ Channel Settings')
                  .setDescription('Here are the **current** settings of your voice channel...\n\nUse the other buttons to modify these settings in real-time!')
                  .addFields(
                    { name: '📝 Status', value: status.toString(), inline: true },
                    { name: '👥 User Limit', value: limit.toString(), inline: true },
                    { name: '🔒 Locked', value: locked, inline: true },
                  )
                  .addFields([
                    { name: 'ℹ️ Tip', value: '• Use the buttons below to **rename**, **lock**, **hide** or **change the status** of your channel!\n• For more options, click on the other buttons.' }
                  ])
                  .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                  .setColor('#00B2FF')
                  .setFooter({ text: `Owner: ${user.username}`, iconURL: user.displayAvatarURL({ dynamic: true }) })
                  .setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
              }

              default:
                const embed = new EmbedBuilder()
                  .setTitle('❌ Unknown action')
                  .setDescription('This action is not recognized.')
                  .setColor('#ED4245')
                  .setFooter({ text: 'OneTab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
        }

        // === Gestion des modals ===
        
        // Modal de renommage
        if (interaction.isModalSubmit() && interaction.customId.startsWith('rename_modal_')) {
            const channelId = interaction.customId.replace('rename_modal_', '');
            const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
            if (!channel) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Channel not found')
                    .setDescription('The voice channel no longer exists.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const ownerId = await redis.get(`creator:${channelId}`);
            if (!ownerId || ownerId !== interaction.user.id) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Access denied')
                    .setDescription('Only the channel owner can rename it.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const newName = interaction.fields.getTextInputValue('new_name').trim();
            if (!newName || newName.length > 100) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Invalid name')
                    .setDescription('The name must be between 1 and 100 characters.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            try {
                await channel.setName(newName);
                const embed = new EmbedBuilder()
                    .setTitle('✅ Channel renamed')
                    .setDescription(`The channel has been renamed to: **${newName}**`)
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            } catch (err) {
                console.error(err);
                const embed = new EmbedBuilder()
                    .setTitle('❌ Error')
                    .setDescription('Error while renaming the channel.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
        }

        // Modal de transfert
        if (interaction.isModalSubmit() && interaction.customId.startsWith('transfer_modal_')) {
            const channelId = interaction.customId.replace('transfer_modal_', '');
            const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
            if (!channel) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Channel not found')
                    .setDescription('The voice channel no longer exists.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const ownerId = await redis.get(`creator:${channelId}`);
            if (!ownerId || ownerId !== interaction.user.id) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Access denied')
                    .setDescription('Only the channel owner can transfer it.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const newOwnerId = interaction.fields.getTextInputValue('new_owner_id').trim();
            if (!newOwnerId || !/^\d+$/.test(newOwnerId)) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Invalid ID')
                    .setDescription('Please enter a valid user ID.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            try {
                const newOwner = await interaction.guild.members.fetch(newOwnerId);
                await redis.set(`creator:${channelId}`, newOwnerId);
                await channel.permissionOverwrites.edit(newOwnerId, {
                    ManageChannels: true,
                    MoveMembers: true,
                    Connect: true,
                    ViewChannel: true
                });
                const embed = new EmbedBuilder()
                    .setTitle('👑 Ownership transferred')
                    .setDescription(`Channel ownership has been transferred to ${newOwner.user.username}`)
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            } catch (err) {
                console.error(err);
                const embed = new EmbedBuilder()
                    .setTitle('❌ Error')
                    .setDescription('User not found or error during transfer.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
        }

        // Modal d'expulsion
        if (interaction.isModalSubmit() && interaction.customId.startsWith('kick_modal_')) {
            const channelId = interaction.customId.replace('kick_modal_', '');
            const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
            if (!channel) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Channel not found')
                    .setDescription('The voice channel no longer exists.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const ownerId = await redis.get(`creator:${channelId}`);
            if (!ownerId || ownerId !== interaction.user.id) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Access denied')
                    .setDescription('Only the channel owner can kick users.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const targetId = interaction.fields.getTextInputValue('user_id').trim();
            if (!targetId || !/^\d+$/.test(targetId)) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Invalid ID')
                    .setDescription('Please enter a valid user ID.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            try {
                const targetMember = channel.members.get(targetId);
                if (!targetMember) {
                    const embed = new EmbedBuilder()
                        .setTitle('❌ User Not Found')
                        .setDescription('This user is not in the voice channel.')
                        .setColor('#ED4245')
                        .setFooter({ text: 'Rayina tab - Voice management' });
                    return interaction.reply({ embeds: [embed], ephemeral: true });
                }

                await targetMember.voice.disconnect('Kicked by channel owner');
                const embed = new EmbedBuilder()
                    .setTitle('👢 User Kicked')
                    .setDescription(`${targetMember.user.username} has been kicked from the channel.`)
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            } catch (err) {
                console.error(err);
                const embed = new EmbedBuilder()
                    .setTitle('❌ Error')
                    .setDescription('Error while kicking the user.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
        }

        // Modal de limite
        if (interaction.isModalSubmit() && interaction.customId.startsWith('limit_modal_')) {
            const channelId = interaction.customId.replace('limit_modal_', '');
            const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
            if (!channel) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Channel not found')
                    .setDescription('The voice channel no longer exists.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const ownerId = await redis.get(`creator:${channelId}`);
            if (!ownerId || ownerId !== interaction.user.id) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Access denied')
                    .setDescription('Only the channel owner can modify the limit.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const limit = parseInt(interaction.fields.getTextInputValue('user_limit').trim());
            if (isNaN(limit) || limit < 0 || limit > 99) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ Invalid limit')
                    .setDescription('The limit must be between 0 and 99.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            try {
                await channel.setUserLimit(limit);
                await redis.set(`limit:${channelId}`, limit);
                const embed = new EmbedBuilder()
                    .setTitle('👥 Limit Set')
                    .setDescription(`User limit set to ${limit === 0 ? 'unlimited' : limit}`)
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            } catch (err) {
                console.error(err);
                const embed = new EmbedBuilder()
                    .setTitle('❌ Error')
                    .setDescription('Error while modifying the limit.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
        }

        // Modal de statut
        if (interaction.isModalSubmit() && interaction.customId.startsWith('status_modal_')) {
            const channelId = interaction.customId.replace('status_modal_', '');
            const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
            if (!channel) {
                console.log(`[MODAL STATUS] Channel not found for ID ${channelId}`);
                const embed = new EmbedBuilder()
                    .setTitle('❌ Channel not found')
                    .setDescription('The voice channel no longer exists.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const ownerId = await redis.get(`creator:${channelId}`);
            if (!ownerId || ownerId !== interaction.user.id) {
                console.log(`[MODAL STATUS] Access denied for user ${interaction.user.id} on channel ${channelId}`);
                const embed = new EmbedBuilder()
                    .setTitle('❌ Access denied')
                    .setDescription('Only the channel owner can modify the status.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const statusText = interaction.fields.getTextInputValue('status_text').trim();
            if (!statusText || statusText.length > 100) {
                console.log(`[MODAL STATUS] Invalid or too long status for channel ${channelId}`);
                const embed = new EmbedBuilder()
                    .setTitle('❌ Invalid status')
                    .setDescription('Status must be between 1 and 100 characters.')
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            try {
                // Improved emoji detection
                let emoji = '🔹';
                let finalStatusText = statusText;
                
                // Check if the first character is an emoji
                const firstChar = statusText.charAt(0);
                const emojiRegex = /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
                
                if (emojiRegex.test(firstChar)) {
                    // Extract emoji and text
                    const emojiMatch = statusText.match(/^[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u);
                    if (emojiMatch) {
                        emoji = emojiMatch[0];
                        finalStatusText = statusText.substring(emojiMatch[0].length).trim();
                        if (!finalStatusText) {
                            finalStatusText = 'Private Room';
                        }
                    }
                }
                
                const statusString = `${emoji} ${finalStatusText}`.slice(0, 100);
                await redis.set(`status:${channelId}`, statusString);
                
                const originalNameKey = `original_name:${channelId}`;
                const currentOriginal = await redis.get(originalNameKey);
                let baseName = currentOriginal || channel.name;
                
                // If current name contains status, extract base name
                if (channel.name.includes(' | ')) {
                  baseName = channel.name.split(' | ')[0];
                }
                
                await redis.set(originalNameKey, baseName);
                await channel.setName(`${baseName} | ${statusString}`.slice(0, 100));
                
                console.log(`[MODAL STATUS] Status set for channel ${channelId}: ${statusString}`);
                const embed = new EmbedBuilder()
                    .setTitle('📝 Status Set')
                    .setDescription(`Channel status set: **${statusString}**`)
                    .setColor('#5865F2')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            } catch (err) {
                console.error('[MODAL STATUS] Error setting status:', err);
                let errorMessage = '💀 Error setting status.';
                if (err.code === 50013) {
                    errorMessage = '💀 I don\'t have permission to manage this channel!';
                } else if (err.code === 10013) {
                    errorMessage = '💀 Channel not found!';
                }
                const embed = new EmbedBuilder()
                    .setTitle('❌ Error')
                    .setDescription(errorMessage)
                    .setColor('#ED4245')
                    .setFooter({ text: 'Rayina tab - Voice management' });
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
        }
    }
}