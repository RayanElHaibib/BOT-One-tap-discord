const { redis } = require('../redisClient');

const DEFAULT_CONFIG = {
  createChannelName: '➕ Create Temp Channel',
  createChannelId: null,
  tempChannelCategory: null,
  tempChannelCategoryId: null,
  autoDeleteEmpty: true,
  allowRenaming: true,
  defaultUserLimit: 0
};

async function getGuildConfig(guildId) {
  try {
    const configKey = `guild:${guildId}:config`;
    const configData = await redis.get(configKey);
    
    if (!configData) {
      console.log(`[CONFIG] ⚠️ Pas de config trouvée pour ${guildId}, création par défaut`);
      const defaultConfig = { ...DEFAULT_CONFIG };
      // Sauvegarde directe sans repasser par updateGuildConfig
      await redis.setex(`guild:${guildId}:config`, 2592000, JSON.stringify(defaultConfig));
      return defaultConfig;
    }
    
    const config = JSON.parse(configData);
    console.log(`[CONFIG] ✅ Config récupérée pour ${guildId}:`, config);
    return { ...DEFAULT_CONFIG, ...config };
  } catch (error) {
    console.error(`[CONFIG] ❌ Erreur récupération config pour ${guildId}:`, error.message);
    return { ...DEFAULT_CONFIG };
  }
}

async function updateGuildConfig(guildId, updates) {
  try {
    const configKey = `guild:${guildId}:config`;
    const currentConfig = await getGuildConfig(guildId);
    const newConfig = { ...currentConfig, ...updates };
    
    // Sauvegarde avec expiration (30 jours)
    await redis.setex(configKey, 2592000, JSON.stringify(newConfig));
    
    console.log(`[CONFIG] ✅ Config mise à jour pour ${guildId}:`, newConfig);
    return newConfig;
  } catch (error) {
    console.error(`[CONFIG] ❌ Erreur mise à jour config pour ${guildId}:`, error.message);
    throw error;
  }
}

module.exports = {
  getGuildConfig,
  updateGuildConfig,
  DEFAULT_CONFIG
};