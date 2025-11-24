const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'ping',
  aliases: ['pong','latencia','uptime','online','tempoonline'],
  description: 'Mostra a latência e o tempo que o bot está online',
  execute: (message, args) => {
    const latency = Date.now() - message.createdTimestamp;

    // rt-fiz isso pra calcula uptime do bot, não sei se vai da certo galera,mals aí 
    let totalSeconds = Math.floor(message.client.uptime / 1000);
    const days = Math.floor(totalSeconds / 86400);
    totalSeconds %= 86400;
    const hours = Math.floor(totalSeconds / 3600);
    totalSeconds %= 3600;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
// luigi- discord.js é ez bro, só tem que saber usar
    // asafgamer- luigi tu fez o código errado bro,tive que corrigir 
    const embed = new EmbedBuilder()
      .setTitle('🏓 Ping & Uptime')
      .setDescription(`**Latência:** ${latency}ms\n**Uptime:** ${days}d ${hours}h ${minutes}m ${seconds}s`)
      .setColor('Green')
      .setFooter({ text: `Comando executado por ${message.author.tag}`, iconURL: message.author.displayAvatarURL() });

    message.channel.send({ embeds: [embed] });
  },
};