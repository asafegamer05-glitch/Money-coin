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

    // Estados do jogo
    const STATE_RUNNING = 'running';
    const STATE_CRASHED = 'crashed';
    const STATE_CASHOUT = 'cashout';

    let multiplier = 1.0;
    let gameState = STATE_RUNNING;
    let crashPoint = Math.random() * 8 + 2.5; // Crash entre 2.5x e 10.5x (mais tempo pra jogar)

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

    const response = await message.reply({ 
      embeds: [gameEmbed], 
      components: [row],
      fetchReply: true
    });

    let lastUpdateTime = Date.now();
    const UPDATE_INTERVAL = 200; // Atualizar a cada 200ms

    // Intervalo único que controla tudo
    const mainInterval = setInterval(async () => {
      if (gameState === STATE_RUNNING) {
        // Aumentar o multiplicador
        multiplier += Math.random() * 0.05 + 0.01;

        // Chance de crash aumenta gradualmente conforme o multiplicador cresce
        const progress = multiplier / crashPoint;
        const crashChance = Math.pow(progress, 3) * 0.05; // Menos agressivo
        
        if (Math.random() < crashChance || multiplier >= crashPoint) {
          gameState = STATE_CRASHED;
        }

        // Atualizar a interface periodicamente
        if (Date.now() - lastUpdateTime > UPDATE_INTERVAL) {
          lastUpdateTime = Date.now();

          const updateEmbed = new EmbedBuilder()
            .setTitle('🎮 CRASH')
            .setColor(multiplier < 2 ? 0xFF6B00 : multiplier < 4 ? 0xFFA500 : 0xFF4500)
            .setDescription('Multiplicador crescendo... Clique em SACAR antes do crash!')
            .addFields(
              { name: '💰 Sua Aposta', value: `${betAmount} moedas`, inline: true },
              { name: '📈 Multiplicador', value: `${multiplier.toFixed(2)}x`, inline: true },
              { name: '💸 Ganho Potencial', value: `${Math.floor(betAmount * multiplier)} moedas`, inline: true }
            )
            .setFooter({ text: 'Crash Game - Money Coin Bot' })
            .setTimestamp();

          try {
            await response.edit({ embeds: [updateEmbed] });
          } catch (e) {
            // Ignorar erros de edit
          }
        }
      } else if (gameState === STATE_CRASHED) {
        // Jogo crashou
        clearInterval(mainInterval);
        collector.stop();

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

        try {
          await response.edit({ embeds: [lossEmbed], components: [row] });
        } catch (e) {
          // Ignorar erros
        }
      }
    }, 150); // Roda a cada 150ms para melhor responsividade

    // Monitorar cliques nos botões
    const collector = response.createMessageComponentCollector({ 
      time: 60000,
      filter: i => i.user.id === message.author.id
    });

    collector.on('collect', async (interaction) => {
      if (interaction.customId === 'crash_cashout') {
        // Responder IMEDIATAMENTE antes de fazer qualquer coisa
        try {
          await interaction.deferUpdate();
        } catch (e) {
          return; // Interação expirou
        }

        if (gameState !== STATE_RUNNING) {
          try {
            await interaction.followUp({ 
              content: '❌ Jogo já terminou!', 
              ephemeral: true 
            });
          } catch (e) {
            // Ignorar
          }
          return;
        }

        gameState = STATE_CASHOUT;
        clearInterval(mainInterval);
        collector.stop();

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

        try {
          await response.edit({ embeds: [winEmbed], components: [row] });
        } catch (e) {
          // Ignorar erros
        }

        try {
          await interaction.followUp({ 
            content: '🎉 Que sorte! Você conseguiu sacar antes do crash!', 
            ephemeral: true 
          });
        } catch (e) {
          // Ignorar erros
        }
      }
    });

    collector.on('end', () => {
      clearInterval(mainInterval);
    });
  }
};
