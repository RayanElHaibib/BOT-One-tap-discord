const { getGuildConfig } = require('../utils/configManager');
const { redis } = require('../redisClient');
const { getOrCreateTextChannel } = require('../utils/voiceHelper');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { ChannelType, PermissionFlagsBits } = require('discord.js');

// Configuration optimisée
const RATE_LIMIT_WINDOW = 30000; // 30 seconds
const RATE_LIMIT_MAX = 2; // max 2 channels per window

// Cache pour les configs (évite les requêtes Redis répétées)
const configCache = new Map();
const CACHE_TTL = 60000; // 1 minute

// Rate limiting optimisé
async function rateLimit(userId, action, maxAttempts) {
  const key = `rate_limit:${userId}:${action}`;
  const pipeline = redis.pipeline();
  pipeline.get(key);
  pipeline.incr(key);
  pipeline.expire(key, RATE_LIMIT_WINDOW / 1000);
  
  const results = await pipeline.exec();
  const current = results[0][1];
  
  return !current || parseInt(current) < maxAttempts;
}

// Cleanup optimisé avec pipeline Redis
async function cleanChannel(channel, guildId) {
  if (!channel) return;
  
  try {
    // Suppression du channel en parallèle avec nettoyage Redis
    const deletePromise = channel.delete();
    
    // Pipeline Redis optimisé
    const pipeline = redis.pipeline();
    const keys = [
      `creator:${channel.id}`,
      `locked:${channel.id}`,
      `hidden:${channel.id}`,
      `limit:${channel.id}`,
      `soundboard:${channel.id}`,
      `status:${channel.id}`,
      `mute_state:${channel.id}`,
      `permitted_roles:${channel.id}`,
      `rejected_roles:${channel.id}`
    ];
    keys.forEach(key => pipeline.del(key));
    
    await Promise.all([deletePromise, pipeline.exec()]);
    
    const channelName = channel?.name || channel?.id || 'unknown';
    console.log(`[CLEANUP] Cleaned up channel: ${channelName}`);
  } catch (error) {
    const channelName = channel?.name || channel?.id || 'unknown';
    console.error(`Failed to clean channel ${channelName}:`, error);
  }
}

// Création de salon optimisée
async function createTempChannel(state, guildId) {
  const { guild, member, channel } = state;
  
  try {
    // Rate limit check rapide
    const isAllowed = await rateLimit(member.id, 'create_temp_channel', 2);
    if (!isAllowed) {
      // Actions en parallèle pour plus de rapidité
      await Promise.all([
        channel.permissionOverwrites.edit(member.id, { Connect: false }).catch(() => {}),
        member.send(`⚠️ You're joining too fast. Chill for a bit before creating another voice channel.`).catch(() => {}),
        member.voice.disconnect().catch(() => {})
      ]);
      
      setTimeout(() => {
        channel.permissionOverwrites.edit(member.id, { Connect: null }).catch(() => {});
      }, 30000);
      return;
    }
    
    if (!member.voice.channelId || member.voice.channelId !== channel.id) return;

    // Création du salon avec permissions correctes
    const tempChannel = await guild.channels.create({
      name: member.user.username,
      type: 2, // VOICE
      parent: channel.parentId || null,
      permissionOverwrites: [
        {
          id: member.id,
          allow: [
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.MoveMembers,
            PermissionFlagsBits.MuteMembers,
            PermissionFlagsBits.DeafenMembers,
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.Speak,
            PermissionFlagsBits.UseVAD
          ]
        },
        {
          id: guild.roles.everyone.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.Speak
          ]
        }
      ]
    });

    // Vérification rapide et déplacement
    if (!member.voice.channel || member.voice.channel.id !== channel.id) {
      await tempChannel.delete().catch(() => {});
      return;
    }

    await member.voice.setChannel(tempChannel).catch(async (moveError) => {
      await tempChannel.delete().catch(() => {});
      return;
    });

    // Redis operations optimisées en pipeline
    const pipeline = redis.pipeline();
    pipeline.set(`creator:${tempChannel.id}`, member.id);
    pipeline.expire(`creator:${tempChannel.id}`, 86400);
    pipeline.exec().catch(() => {});

    // Message de bienvenue en arrière-plan (non-bloquant)
    setImmediate(async () => {
      try {
        const BUTTON_ICONS = {
          lock: '<:verrouilleralt:1393654042647072828>',
          unlock: '<:unlock:1393654040193400832>',
          rename: '<:notes:1393698906499715264>',
          transfer: '<:crown1:1393695768048570548>',
          settings: '<:setting:1393654031519322303>',
          mute: '<:mute:1393654029153730650>',
          unmute: '<:volume:1393654026780016720>',
          hide: '<:invisible:1393654038087598152>',
          unhide: '<:show:1393654035935920128>',
          status: '<:web:1393693400800165939>',
        };
        
        const embed = new EmbedBuilder()
          .setTitle(`Voice channel created by ${member.user.username}`)
          .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
          .setDescription(`\n・ Control your private room using the buttons below\n\n・ More help topics by using : \`.v help\` \n\nFor more info, contact \`${member.user.username}\` \n`)
          .setImage('https://i.pinimg.com/1200x/7f/6d/c5/7f6dc5a74f7a8b2bd60d3adf4b1a3338.jpg')
          .setColor('#5865F2')
          .setFooter({ text: 'Rayina tab - Voice management' });
          
        const row1 = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`vc_lock_${tempChannel.id}`).setEmoji(BUTTON_ICONS.lock).setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`vc_unlock_${tempChannel.id}`).setEmoji(BUTTON_ICONS.unlock).setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`vc_hide_${tempChannel.id}`).setEmoji(BUTTON_ICONS.hide).setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`vc_unhide_${tempChannel.id}`).setEmoji(BUTTON_ICONS.unhide).setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`vc_transfer_${tempChannel.id}`).setEmoji(BUTTON_ICONS.transfer).setStyle(ButtonStyle.Secondary).setLabel('Claim')
        );
        
        const row2 = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`vc_rename_${tempChannel.id}`).setEmoji(BUTTON_ICONS.rename).setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`vc_mute_${tempChannel.id}`).setEmoji(BUTTON_ICONS.mute).setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`vc_unmute_${tempChannel.id}`).setEmoji(BUTTON_ICONS.unmute).setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`vc_settings_${tempChannel.id}`).setEmoji(BUTTON_ICONS.settings).setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`vc_status_${tempChannel.id}`).setEmoji(BUTTON_ICONS.status).setStyle(ButtonStyle.Secondary)
        );
        
        await tempChannel.send({
          content: `${member} `,
          embeds: [embed],
          components: [row1, row2]
        });
      } catch (_) {}
    });
    
  } catch (error) {
    console.error('[CREATE] Error creating temp channel:', error);
  }
}

// Fonction de cache optimisée
async function getCachedConfig(guildId) {
  const cached = configCache.get(guildId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.config;
  }
  
  try {
    const config = await getGuildConfig(guildId);
    configCache.set(guildId, { config, timestamp: Date.now() });
    return config;
  } catch (error) {
    console.error(`[CACHE] Error fetching config for ${guildId}:`, error.message);
    return null;
  }
}

module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState) {
    // Early return si pas de changement de channel
    if (oldState.channelId === newState.channelId) return;

    try {
      const guildId = newState.guild?.id || oldState.guild.id;
      const userId = newState.member?.id || oldState.member?.id;
      // Récupération de config avec cache
      const config = await getCachedConfig(guildId);
      // Vérification rapide de la config
      if (!config?.createChannelId) {
        return;
      }
      // Création de salon temporaire (optimisé)
      if (newState.channel?.id === config.createChannelId) {
        console.log(`[VOICE] 🎯 Creating temp channel for ${newState.member?.user?.username}`);
        createTempChannel(newState, guildId).catch(error => {
          console.error(`[VOICE] ❌ Error creating temp channel:`, error.message);
        });
      }
      // Nettoyage optimisé des salons vides
      if (oldState.channel && oldState.channel.name !== config.createChannelName) {
        if (oldState.channel.members?.size === 0) {
          // Vérifie que le salon a été créé par ce bot (clé creator:<channel.id> présente)
          const isBotTempChannel = await redis.get(`creator:${oldState.channel.id}`);
          if (isBotTempChannel) {
            cleanChannel(oldState.channel, guildId).catch(() => {});
          } else {
            // Ne rien faire : ce salon n'a pas été créé par ce bot
          }
        }
      }

      // === LOGIQUE TASK TIMER ===
      // Vérifie pour chaque salon vocal temporaire si le créateur est présent et 5+ membres
      const checkTaskTimer = async (voiceChannel) => {
        if (!voiceChannel) return;
        const channelId = voiceChannel.id;
        const creatorId = await redis.get(`creator:${channelId}`);
        if (!creatorId) return;
        const creatorPresent = voiceChannel.members.has(creatorId);
        const memberCount = voiceChannel.members.size;
        const timerKey = `task_timer:${channelId}`;
        const readyKey = `task_ready:${channelId}`;
        // Si conditions remplies, on démarre le timer si pas déjà lancé
        if (creatorPresent && memberCount >= 5) {
          const timerExists = await redis.get(timerKey);
          const alreadyReady = await redis.get(readyKey);
          if (!timerExists && !alreadyReady) {
            // Démarre un timer de 20 minutes (1200s)
            await redis.set(timerKey, '1', 'EX', 1200);
            setTimeout(async () => {
              // Vérifie à la fin du timer que les conditions sont toujours remplies
              const currentCreator = await redis.get(`creator:${channelId}`);
              const channel = voiceChannel.guild.channels.cache.get(channelId);
              if (currentCreator === creatorId && channel && channel.members.has(creatorId) && channel.members.size >= 5) {
                await redis.set(readyKey, '1', 'EX', 3600); // 1h de validité pour claim
              }
              await redis.del(timerKey);
            }, 1200 * 1000);
            // Optionnel: informer le créateur que le timer a démarré
            try {
              const member = voiceChannel.guild.members.cache.get(creatorId);
              if (member) member.send('⏳ Task timer started! Stay 20 minutes with at least 5 members to claim your task.');
            } catch {}
          }
        } else {
          // Si conditions non remplies, on annule le timer
          await redis.del(timerKey);
        }
      };
      // Vérifie l'ancien et le nouveau salon si ce sont des salons vocaux
      if (oldState.channel && oldState.channel.type === 2) {
        await checkTaskTimer(oldState.channel);
      }
      if (newState.channel && newState.channel.type === 2) {
        await checkTaskTimer(newState.channel);
      }
    } catch (error) {
      console.error('[VOICE] ❌ Critical error in voiceStateUpdate:', error);
    }
  }
};