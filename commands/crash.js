const { getUserCoins, addCoins, removeCoins } = require('../data/economy');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  name: 'crash',
  aliases: ['crash-game', 'crashgame'],
  description: 'Jogo de Crash - veja o multiplicador crescer e retire antes que crash!',
  
  execute: async (message, args) => {
    const betAmount = parseInt(args[0]);

    if (!betAmount || isNaN(betAmount) || betAmount <= 0) {
      return message.reply('❌ Use: `C!crash <quantidade>` (exemplo: `C!crash 100`)');
    }

    const playerCoins = getUserCoins(message.author.id);

    if (playerCoins < betAmount) {
      return message.reply(`❌ Você não tem moedas suficientes! (Você tem: ${playerCoins} moedas)`);
    }

    // Descontar a aposta
    removeCoins(message.author.id, betAmount);

    let multiplier = 1.0;
    let crashed = false;
    let cashedOut = false;
    let gameRunning = true;
    let crashPoint = Math.random() * 5 + 1; // Crash entre 1.0x e 6.0x (mais realista)

    // Criar embed inicial
    const gameEmbed = new EmbedBuilder()
      .setTitle('🎮 CRASH')
      .setColor(0xFF6B00)
      .setDescription('Multiplicador crescendo... Clique em SACAR antes do crash!')
      .addFields(
        { name: '💰 Sua Aposta', value: `${betAmount} moedas`, inline: true },
        { name: '📈 Multiplicador', value: `${multiplier.toFixed(2)}x`, inline: true },
        { name: '💸 Ganho Potencial', value: `${Math.floor(betAmount * multiplier)} moedas`, inline: true }
      )
      .setFooter({ text: 'Crash Game - Money Coin Bot' })
      .setTimestamp();

    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('crash_cashout')
          .setLabel('💸 SACAR AGORA')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId('crash_wait')
          .setLabel('⏳ Esperar mais')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(true)
      );

    const response = await message.reply({ 
      embeds: [gameEmbed], 
      components: [row],
      fetchReply: true
    });

    // Simular o multiplicador crescendo
    const gameInterval = setInterval(() => {
      if (crashed || cashedOut) {
        clearInterval(gameInterval);
        return;
      }

      // Aumentar o multiplicador
      multiplier += Math.random() * 0.05 + 0.01; // Aumenta entre 0.01 e 0.06 por iteração

      // Chance de crash aumenta conforme o multiplicador cresce
      const crashChance = Math.pow(multiplier / crashPoint, 2) * 0.1;
      
      if (Math.random() < crashChance || multiplier >= crashPoint) {
        crashed = true;
        gameRunning = false;
      }
    }, 500); // Atualiza a cada 500ms

    // Monitorar cliques nos botões
    const collector = response.createMessageComponentCollector({ time: 60000 });

    collector.on('collect', async (interaction) => {
      if (interaction.user.id !== message.author.id) {
        return interaction.reply({ 
          content: '❌ Este não é seu jogo!', 
          ephemeral: true 
        });
      }

      if (interaction.customId === 'crash_cashout') {
        if (cashedOut || crashed) {
          return interaction.reply({ 
            content: '❌ Jogo já terminou!', 
            ephemeral: true 
          });
        }

        cashedOut = true;
        gameRunning = false;
        clearInterval(gameInterval);

        const winnings = Math.floor(betAmount * multiplier);
        addCoins(message.author.id, winnings);

        const winEmbed = new EmbedBuilder()
          .setTitle('✅ VOCÊ SACOU!')
          .setColor(0x00FF00)
          .setDescription(`Você retirou no multiplicador **${multiplier.toFixed(2)}x**`)
          .addFields(
            { name: '💰 Aposta Original', value: `${betAmount} moedas`, inline: true },
            { name: '📈 Multiplicador', value: `${multiplier.toFixed(2)}x`, inline: true },
            { name: '💸 Ganho Total', value: `**${winnings} moedas** ✨`, inline: true },
            { name: '📊 Lucro', value: `+${winnings - betAmount} moedas`, inline: true }
          )
          .setFooter({ text: 'Parabéns! Crash Game - Money Coin Bot' })
          .setTimestamp();

        row.components.forEach(btn => btn.setDisabled(true));
        await response.edit({ embeds: [winEmbed], components: [row] });
        await interaction.reply({ 
          content: '🎉 Que sorte! Você conseguiu sacar antes do crash!', 
          ephemeral: true 
        });
      }
    });

    // Atualizar a mensagem enquanto o jogo está rodando
    const updateInterval = setInterval(async () => {
      if (!gameRunning) {
        clearInterval(updateInterval);
        return;
      }

      const updateEmbed = new EmbedBuilder()
        .setTitle('🎮 CRASH')
        .setColor(multiplier < 2 ? 0xFF6B00 : multiplier < 4 ? 0xFFA500 : 0xFF4500)
        .setDescription(crashed ? '💥 CRASH! Você perdeu!' : 'Multiplicador crescendo... Clique em SACAR antes do crash!')
        .addFields(
          { name: '💰 Sua Aposta', value: `${betAmount} moedas`, inline: true },
          { name: '📈 Multiplicador', value: `${multiplier.toFixed(2)}x`, inline: true },
          { name: '💸 Ganho Potencial', value: `${Math.floor(betAmount * multiplier)} moedas`, inline: true }
        )
        .setFooter({ text: 'Crash Game - Money Coin Bot' })
        .setTimestamp();

      if (crashed) {
        const lossEmbed = new EmbedBuilder()
          .setTitle('❌ CRASH!')
          .setColor(0xFF0000)
          .setDescription(`O multiplicador crashou em **${multiplier.toFixed(2)}x**`)
          .addFields(
            { name: '💰 Aposta', value: `${betAmount} moedas (PERDIDA)`, inline: true },
            { name: '📈 Crash em', value: `${multiplier.toFixed(2)}x`, inline: true },
            { name: '💸 Novo Saldo', value: `${getUserCoins(message.author.id)} moedas`, inline: true }
          )
          .setFooter({ text: 'Que azar! Crash Game - Money Coin Bot' })
          .setTimestamp();

        row.components.forEach(btn => btn.setDisabled(true));
        await response.edit({ embeds: [lossEmbed], components: [row] });
        collector.stop();
        clearInterval(updateInterval);
        clearInterval(gameInterval);
      } else {
        await response.edit({ embeds: [updateEmbed] });
      }
    }, 300); // Atualiza a cada 300ms
  }
};
