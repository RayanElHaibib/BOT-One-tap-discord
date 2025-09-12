const { EmbedBuilder } = require('discord.js');
const { forceUpdateLeaderboard } = require('../../utils/leaderboardManager');

// Configuration des rôles
const HIGH_ROLE_IDS = ['1373603481524502570' , '1372700459193729126' , '1372700468782039110' , '1373624244897841162' , '1377334338840166420' , '1399199681380094062' , '1377333188191588533' , '1378092097365868688'];

// Utilitaire pour vérifier les rôles
function hasRole(member, roleIds) {
    return member.roles.cache.some(role => roleIds.includes(role.id));
}

// Fonction pour créer un embed d'erreur standardisé
function createErrorEmbed(title, description, color = '#ED4245') {
    return new EmbedBuilder()
        .setAuthor({ 
            name: 'late Night', 
            iconURL: 'https://cdn.discordapp.com/avatars/1395739396128378920/a_205db0dad201aa0645e8d9bffdac9a99.gif?size=1024'
        })
        .setTitle(title)
        .setDescription(description)
        .setColor(color)
        .setFooter({ text: 'OneTab - Task system' });
}

// Fonction pour créer un embed de succès standardisé
function createSuccessEmbed(description) {
    return new EmbedBuilder()
        .setAuthor({ 
            name: 'late Night', 
            iconURL: 'https://cdn.discordapp.com/avatars/1395739396128378920/a_205db0dad201aa0645e8d9bffdac9a99.gif?size=1024'
        })
        .setDescription(description)
        .setColor('#57F287')
        .setFooter({ text: 'OneTab - Task system' });
}

module.exports = {
    name: 'leaderboard',
    aliases: ['lb', 'top'],
    description: 'Gérer le leaderboard des tâches (High role only)',
    async execute(message, args) {
        try {
            // Vérifier que l'utilisateur a un rôle high
            if (!hasRole(message.member, HIGH_ROLE_IDS)) {
                return message.reply({ embeds: [createErrorEmbed('⛔ Permission Denied', 'Only high role members can manage the leaderboard.', '#FEE75C')] });
            }

            const subcommand = args[0]?.toLowerCase();

            if (!subcommand || subcommand === 'refresh' || subcommand === 'update') {
                // Forcer la mise à jour du leaderboard
                await forceUpdateLeaderboard(message.guild);
                return message.reply({ embeds: [createSuccessEmbed('🔄 Leaderboard mis à jour avec succès !')] });
            } else if (subcommand === 'help') {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('📊 Commandes Leaderboard')
                        .setDescription('Commandes disponibles pour gérer le leaderboard :')
                        .addFields(
                            {
                                name: '🔄 `+leaderboard` ou `+leaderboard refresh`',
                                value: 'Force la mise à jour du leaderboard',
                                inline: false
                            },
                            {
                                name: '📋 `+leaderboard help`',
                                value: 'Affiche cette aide',
                                inline: false
                            }
                        )
                        .setColor('#5865F2')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            } else {
                return message.reply({ embeds: [createErrorEmbed('❌ Commande inconnue', 'Utilisez `+leaderboard help` pour voir les commandes disponibles.', '#FEE75C')] });
            }

        } catch (error) {
            console.error('[LEADERBOARD COMMAND] Critical error:', error);
            message.reply({ embeds: [createErrorEmbed('❌ System Error', 'An unexpected error occurred. Please try again later.')] });
        }
    }
}; 