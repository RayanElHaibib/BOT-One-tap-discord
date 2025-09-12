const { EmbedBuilder } = require('discord.js');
const { dataManager } = require('./dataManager');
const { errorHandler } = require('./errorHandler');

// Configuration
const TASK_LEADERBOARD_CHANNEL_ID = '1395159806838444112';

// Cache pour stocker le message du leaderboard
let leaderboardMessage = null;
let leaderboardCheckInterval = null;

// Fonction pour créer l'embed du leaderboard
function createLeaderboardEmbed(taskData) {
    try {
        // Trier les utilisateurs par nombre de tâches (décroissant)
        const sortedUsers = Object.entries(taskData)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 10); // Top 10 seulement

        let description = '';
        let rank = 1;

        if (sortedUsers.length === 0) {
            description = '📊 **Aucune tâche complétée pour le moment.**\n\nCommencez à utiliser `+task` pour apparaître dans le classement !';
        } else {
            for (const [userId, taskCount] of sortedUsers) {
                let medal = '';
                if (rank === 1) medal = '🥇';
                else if (rank === 2) medal = '🥈';
                else if (rank === 3) medal = '🥉';
                else medal = `**${rank}.**`;

                description += `${medal} <@${userId}> - **${taskCount}** tâches\n`;
                rank++;
            }
        }

        return new EmbedBuilder()
            .setAuthor({ 
                name: '🏆 Task Leaderboard', 
                iconURL: 'https://cdn.discordapp.com/avatars/1395739396128378920/a_205db0dad201aa0645e8d9bffdac9a99.gif?size=1024'
            })
            .setTitle('📊 Classement des Staff')
            .setDescription(description)
            .setColor('#5865F2')
            .addFields(
                {
                    name: '📈 Total des tâches',
                    value: `**${Object.values(taskData).reduce((a, b) => a + b, 0)}** tâches complétées`,
                    inline: true
                },
                {
                    name: '👥 Staff participants',
                    value: `**${Object.keys(taskData).length}** membres`,
                    inline: true
                },
                {
                    name: '⏰ Dernière mise à jour',
                    value: new Date().toLocaleString('fr-FR', { 
                        day: 'numeric', 
                        month: 'long', 
                        hour: '2-digit', 
                        minute: '2-digit' 
                    }),
                    inline: true
                }
            )
            .setFooter({ 
                text: 'OneTab - Task Leaderboard • Mise à jour en temps réel', 
                iconURL: 'https://cdn.discordapp.com/avatars/1395739396128378920/a_205db0dad201aa0645e8d9bffdac9a99.gif?size=1024'
            })
            .setTimestamp();
    } catch (error) {
        console.error('[LEADERBOARD] Error creating leaderboard embed:', error);
        return null;
    }
}

// Fonction pour envoyer ou mettre à jour le leaderboard
async function updateLeaderboard(guild) {
    try {
        const leaderboardChannel = guild.channels.cache.get(TASK_LEADERBOARD_CHANNEL_ID);
        if (!leaderboardChannel) {
            console.error('[LEADERBOARD] Leaderboard channel not found:', TASK_LEADERBOARD_CHANNEL_ID);
            return;
        }

        // Récupérer les données des tâches
        const taskData = await dataManager.getTaskData(guild.id);
        if (!taskData) {
            console.error('[LEADERBOARD] Failed to get task data');
            return;
        }

        // Créer l'embed du leaderboard
        const leaderboardEmbed = createLeaderboardEmbed(taskData);
        if (!leaderboardEmbed) {
            console.error('[LEADERBOARD] Failed to create leaderboard embed');
            return;
        }

        // Si on a déjà un message, essayer de le mettre à jour
        if (leaderboardMessage) {
            try {
                // Vérifier si le message existe encore avant de le modifier
                await leaderboardMessage.fetch();
                await leaderboardMessage.edit({ embeds: [leaderboardEmbed] });
                console.log('[LEADERBOARD] Leaderboard updated successfully');
            } catch (error) {
                if (error.code === 10008) { // Unknown Message
                    console.log('[LEADERBOARD] Message was deleted, creating new one');
                    leaderboardMessage = null;
                } else {
                    console.error('[LEADERBOARD] Error updating leaderboard message:', error);
                    leaderboardMessage = null;
                }
            }
        }

        // Si on n'a pas de message ou s'il a été supprimé, en créer un nouveau
        if (!leaderboardMessage) {
            try {
                // Supprimer les anciens messages de leaderboard (optionnel)
                const messages = await leaderboardChannel.messages.fetch({ limit: 10 });
                const oldLeaderboards = messages.filter(msg => 
                    msg.author.id === guild.client.user.id && 
                    msg.embeds.length > 0 && 
                    msg.embeds[0].title === '📊 Classement des Staff'
                );
                
                if (oldLeaderboards.size > 0) {
                    await leaderboardChannel.bulkDelete(oldLeaderboards);
                }

                // Créer le nouveau message
                leaderboardMessage = await leaderboardChannel.send({ embeds: [leaderboardEmbed] });
                console.log('[LEADERBOARD] New leaderboard message created');
            } catch (error) {
                console.error('[LEADERBOARD] Error creating new leaderboard message:', error);
            }
        }

    } catch (error) {
        console.error('[LEADERBOARD] Error updating leaderboard:', error);
        await errorHandler.handleError(error, {
            category: 'leaderboard_system',
            operation: 'update_leaderboard',
            guildId: guild.id
        });
    }
}

// Fonction pour initialiser le leaderboard
async function initializeLeaderboard(guild) {
    try {
        console.log('[LEADERBOARD] Initializing leaderboard for guild:', guild.id);
        await updateLeaderboard(guild);
        
        // Démarrer le monitoring périodique
        startLeaderboardMonitoring(guild);
    } catch (error) {
        console.error('[LEADERBOARD] Error initializing leaderboard:', error);
    }
}

// Fonction pour vérifier si le message du leaderboard existe encore
async function checkLeaderboardMessage(guild) {
    try {
        if (!leaderboardMessage) {
            console.log('[LEADERBOARD] No cached message, creating new one');
            await updateLeaderboard(guild);
            return;
        }

        // Essayer de récupérer le message pour vérifier s'il existe encore
        try {
            await leaderboardMessage.fetch();
            console.log('[LEADERBOARD] Message still exists, no action needed');
        } catch (error) {
            if (error.code === 10008) { // Unknown Message
                console.log('[LEADERBOARD] Message was deleted, recreating...');
                leaderboardMessage = null;
                await updateLeaderboard(guild);
            } else {
                console.error('[LEADERBOARD] Error checking message:', error);
            }
        }
    } catch (error) {
        console.error('[LEADERBOARD] Error in checkLeaderboardMessage:', error);
    }
}

// Fonction pour démarrer la vérification périodique
function startLeaderboardMonitoring(guild) {
    try {
        // Arrêter l'intervalle existant s'il y en a un
        if (leaderboardCheckInterval) {
            clearInterval(leaderboardCheckInterval);
        }

        // Vérifier toutes les 30 secondes si le message existe encore
        leaderboardCheckInterval = setInterval(async () => {
            await checkLeaderboardMessage(guild);
        }, 30000); // 30 secondes

        console.log('[LEADERBOARD] Started periodic monitoring for guild:', guild.id);
    } catch (error) {
        console.error('[LEADERBOARD] Error starting monitoring:', error);
    }
}

// Fonction pour arrêter la vérification périodique
function stopLeaderboardMonitoring() {
    try {
        if (leaderboardCheckInterval) {
            clearInterval(leaderboardCheckInterval);
            leaderboardCheckInterval = null;
            console.log('[LEADERBOARD] Stopped periodic monitoring');
        }
    } catch (error) {
        console.error('[LEADERBOARD] Error stopping monitoring:', error);
    }
}

// Fonction pour forcer la mise à jour du leaderboard
async function forceUpdateLeaderboard(guild) {
    try {
        leaderboardMessage = null; // Forcer la création d'un nouveau message
        await updateLeaderboard(guild);
    } catch (error) {
        console.error('[LEADERBOARD] Error forcing leaderboard update:', error);
    }
}

module.exports = {
    updateLeaderboard,
    initializeLeaderboard,
    forceUpdateLeaderboard,
    startLeaderboardMonitoring,
    stopLeaderboardMonitoring,
    checkLeaderboardMessage,
    TASK_LEADERBOARD_CHANNEL_ID
}; 