const { PermissionsBitField } = require('discord.js');
const { redis } = require('../../redisClient');
const { EmbedBuilder } = require('discord.js');

// À compléter par l'utilisateur
const STAFF_ROLE_IDS = ['1372723869047328768', '1372700522813063238', '1372724838392926279', '1372700477762048131'];
const HIGH_ROLE_IDS = ['1378092097365868688', '1372700468782039110', '1377333188191588533' , '1379698579773460490' ];
const OWNER_USER_IDS = ['1366651120373600296', '586771128882692096' ]; // Remplace par les vrais IDs autorisés

// Utilitaire pour vérifier les rôles
function hasRole(member, roleIds) {
    return member.roles.cache.some(role => roleIds.includes(role.id));
}

module.exports = {
    name: 'task',
    description: 'Claim, list, or clear tasks for staff.',
    async execute(message, args) {
        const subcommand = args[0];
        const userId = message.author.id;
        const guildId = message.guild.id;

        if (!subcommand) {
            // Commande +task (claim)
            const voiceChannel = message.member.voice.channel;
            if (!voiceChannel) {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('❌ Error')
                        .setDescription('💌 You must be in a voice channel to claim a task.')
                        .setColor('#ED4245')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            }
            // Vérification staff/leader/support (tous dans STAFF_ROLE_IDS)
            if (!hasRole(message.member, STAFF_ROLE_IDS)) {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('⛔ Permission Denied')
                        .setDescription('😒 You do not have permission to claim a task.')
                        .setColor('#FEE75C')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            }
            const channelId = voiceChannel.id;
            const creatorId = await redis.get(`creator:${channelId}`);
            if (creatorId !== userId) {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('⛔ Permission Denied')
                        .setDescription('Only the creator of this voice channel can claim the task.')
                        .setColor('#FEE75C')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            }
            if (voiceChannel.members.size < 5) {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('ℹ️ Not Enough Members')
                        .setDescription('There must be at least 5 members in your voice channel to claim the task.')
                        .setColor('#FEE75C')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            }
            const readyKey = `task_ready:${channelId}`;
            const isReady = await redis.get(readyKey);
            if (!isReady) {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('⏳ Not Ready')
                        .setDescription('You have not met the requirements yet. Stay 20 minutes with at least 5 members.')
                        .setColor('#FEE75C')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            }
            // Claim la task
            const key = `tasks:${guildId}`;
            const field = userId;
            redis.hincrby(key, field, 1, (err, newCount) => {
                if (err) {
                    return message.reply({ embeds: [
                        new EmbedBuilder()
                            .setTitle('❌ Error')
                            .setDescription('Error while claiming your task.')
                            .setColor('#ED4245')
                            .setFooter({ text: 'OneTab - Task system' })
                    ] });
                }
                // Supprime le flag pour éviter le double claim
                redis.del(readyKey);
                message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('✅ Task Claimed')
                        .setDescription(`You have now completed **${newCount}** tasks.`)
                        .setColor('#57F287')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
                // Envoie un DM de félicitations
                try {
                    message.author.send(`🎉 Congratulations! You have successfully claimed a task. Total tasks completed: ${newCount}`);
                } catch (e) {
                    // Ignore si l'utilisateur a les DM fermés
                }
            });
        } else if (subcommand === 'list') {
            // Commande +task list
            if (!hasRole(message.member, HIGH_ROLE_IDS)) {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('⛔ Permission Denied')
                        .setDescription('You do not have permission to view the task list.')
                        .setColor('#FEE75C')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            }
            const key = `tasks:${guildId}`;
            let data;
            try {
                data = await redis.hgetall(key);
            } catch (err) {
                data = null;
            }
            if (!data || Object.keys(data).length === 0) {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('ℹ️ No Data')
                        .setDescription('No task data found.')
                        .setColor('#FEE75C')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            }
            let reply = '';
            try {
                for (const [user, count] of Object.entries(data)) {
                    let name = user;
                    try {
                        const member = message.guild.members.cache.get(user);
                        name = member ? member.user.tag : user;
                    } catch (e) {
                        name = user;
                    }
                    reply += `• **${name}** : ${count}\n`;
                }
            } catch (err) {
                reply = 'Erreur lors de la récupération des membres.';
            }
            message.reply({ embeds: [
                new EmbedBuilder()
                    .setTitle('📋 Task List')
                    .setDescription(reply)
                    .setColor('#5865F2')
                    .setFooter({ text: 'OneTab - Task system' })
            ] });
        } else if (subcommand === 'clear') {
            // Commande +task clear
            if (!OWNER_USER_IDS.includes(message.author.id)) {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('⛔ Permission Denied')
                        .setDescription('You do not have permission to clear the task data.')
                        .setColor('#FEE75C')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            }
            const key = `tasks:${guildId}`;
            try {
                await redis.del(key);
            } catch (err) {
                return message.reply({ embeds: [
                    new EmbedBuilder()
                        .setTitle('❌ Error')
                        .setDescription('Error while clearing task data.')
                        .setColor('#ED4245')
                        .setFooter({ text: 'OneTab - Task system' })
                ] });
            }
            message.reply({ embeds: [
                new EmbedBuilder()
                    .setTitle('🧹 Task Data Cleared')
                    .setDescription('All task data has been reset.')
                    .setColor('#57F287')
                    .setFooter({ text: 'OneTab - Task system' })
            ] });
        } else {
            message.reply({ embeds: [
                new EmbedBuilder()
                    .setTitle('ℹ️ Usage')
                    .setDescription('Unknown subcommand. Use `+task`, `+task list`, or `+task clear`.')
                    .setColor('#FEE75C')
                    .setFooter({ text: 'OneTab - Task system' })
            ] });
        }
    },
}; 