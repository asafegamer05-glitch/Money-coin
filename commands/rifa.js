const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getUserCoins, removeCoins, addCoins } = require('../data/economy.js');

const raffles = new Map(); // Raças ativas
const menuSetup = new Map(); // Menu de setup de rifa

const OWNER_ID = '1257311678891163722';

module.exports = {
  name: 'rifa',
  aliases: ['raffle', 'lottery'],
  description: 'Sistema de Rifa',
  execute: async function(message, args) {
    const subcommand = args[0]?.toLowerCase();

    if (!subcommand || subcommand === 'start') {
      // Apenas owner pode criar rifa
      if (message.author.id !== OWNER_ID) {
        return message.reply('❌ Apenas o owner pode criar rifas!');
      }

      // Criar menu de seleção de preço
      const menuId = message.author.id + Date.now();
      menuSetup.set(menuId, { price: 50, channel: message.channelId });

      const embed = new EmbedBuilder()
        .setTitle('⚙️ Configurar Rifa')
        .setColor(0xFF00FF)
        .setDescription('**Selecione o preço do ticket:**\n\n🎟️ Preço Atual: **50 moedas**')
        .addFields(
          { name: '📊 Como Funciona', value: 'Use os botões abaixo para ajustar o valor do ticket da rifa' }
        );

      const minusButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_minus_${menuId}`)
        .setLabel('➖')
        .setStyle(ButtonStyle.Danger);

      const minusLargeButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_minus_10_${menuId}`)
        .setLabel('➖ -10')
        .setStyle(ButtonStyle.Danger);

      const plusButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_plus_${menuId}`)
        .setLabel('➕')
        .setStyle(ButtonStyle.Success);

      const plusLargeButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_plus_10_${menuId}`)
        .setLabel('➕ +10')
        .setStyle(ButtonStyle.Success);

      const confirmButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_confirm_${menuId}`)
        .setLabel('✅ Confirmar')
        .setStyle(ButtonStyle.Primary);

      const row1 = new ActionRowBuilder().addComponents(minusLargeButton, minusButton, plusButton, plusLargeButton);
      const row2 = new ActionRowBuilder().addComponents(confirmButton);

      await message.reply({ embeds: [embed], components: [row1, row2] });
      
      return;
    }

    if (subcommand === 'info' || subcommand === 'i') {
      const rifaId = args[1];
      if (!rifaId) {
        return message.reply('❌ Especifique o ID da rifa!');
      }

      const raffle = Array.from(raffles.values()).find(r => r.id.startsWith(rifaId));
      if (!raffle) {
        return message.reply('❌ Rifa não encontrada!');
      }

      const participantList = Array.from(raffle.participants.entries())
        .map(([userId, tickets]) => `<@${userId}>: ${tickets} tickets`)
        .slice(0, 10)
        .join('\n') || 'Nenhum participante ainda';

      const embed = new EmbedBuilder()
        .setTitle('📊 Informações da Rifa')
        .setColor(0xFF00FF)
        .addFields(
          { name: 'Criador', value: `<@${raffle.creator}>`, inline: true },
          { name: 'Preço/Ticket', value: `${raffle.ticketPrice} moedas`, inline: true },
          { name: 'Tickets Vendidos', value: `${raffle.totalTickets}`, inline: true },
          { name: 'Pote Total', value: `${raffle.pot} moedas`, inline: true },
          { name: 'Status', value: raffle.active ? '🟢 Ativa' : '🔴 Sorteada', inline: true },
          { name: 'Participantes', value: participantList, inline: false }
        )
        .setFooter({ text: `ID: ${raffle.id.slice(0, 12)}...` });

      return message.reply({ embeds: [embed] });
    }

    return message.reply('❌ Subcomando inválido!\n**Opções:** `start`, `info`');
  },

  handleInteraction: async function(interaction, client) {
    if (!interaction.customId.startsWith('rifa_')) return;

    const parts = interaction.customId.split('_');
    const action = parts[1];
    const raffleId = parts[parts.length - 1];

    // Lidar com menu de setup
    if (action === 'setup') {
      const menuId = raffleId;
      const setup = menuSetup.get(menuId);
      
      if (!setup) {
        return interaction.reply({ content: '❌ Menu expirou!', ephemeral: true });
      }

      const setupAction = parts[2];

      if (setupAction === 'minus') {
        setup.price = Math.max(10, setup.price - 1);
      } else if (setupAction === 'minus' && parts[3]) {
        setup.price = Math.max(10, setup.price - 10);
      } else if (setupAction === 'plus') {
        setup.price += 1;
      } else if (setupAction === 'plus' && parts[3]) {
        setup.price += 10;
      } else if (setupAction === 'confirm') {
        // Criar a rifa
        const newRaffleId = interaction.user.id + Date.now();
        const raffle = {
          id: newRaffleId,
          creator: interaction.user.id,
          creatorName: interaction.user.username,
          ticketPrice: setup.price,
          participants: new Map(),
          totalTickets: 0,
          pot: 0,
          active: true,
          channel: interaction.channelId
        };

        raffles.set(newRaffleId, raffle);
        menuSetup.delete(menuId);

        const embed = new EmbedBuilder()
          .setTitle('🎟️ Nova Rifa Iniciada!')
          .setColor(0xFF00FF)
          .setDescription(`**Criada por:** <@${interaction.user.id}>\n**Preço do Ticket:** ${setup.price} moedas\n**Tickets Vendidos:** 0\n**Pote:** 0 moedas`);

        const buyButton = new ButtonBuilder()
          .setCustomId(`rifa_buy_${newRaffleId}`)
          .setLabel('Comprar Ticket')
          .setStyle(ButtonStyle.Success)
          .setEmoji('🎟️');

        const infoButton = new ButtonBuilder()
          .setCustomId(`rifa_info_${newRaffleId}`)
          .setLabel('Ver Info')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('📊');

        const drawButton = new ButtonBuilder()
          .setCustomId(`rifa_draw_${newRaffleId}`)
          .setLabel('Sortear')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🎰');

        const row = new ActionRowBuilder().addComponents(buyButton, infoButton, drawButton);
        const msg = await interaction.update({ embeds: [embed], components: [row] });

        raffle.messageId = msg.id;
        return;
      }

      // Atualizar o menu
      const embed = new EmbedBuilder()
        .setTitle('⚙️ Configurar Rifa')
        .setColor(0xFF00FF)
        .setDescription(`**Selecione o preço do ticket:**\n\n🎟️ Preço Atual: **${setup.price} moedas**`)
        .addFields(
          { name: '📊 Como Funciona', value: 'Use os botões abaixo para ajustar o valor do ticket da rifa' }
        );

      const minusButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_minus_${menuId}`)
        .setLabel('➖')
        .setStyle(ButtonStyle.Danger);

      const minusLargeButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_minus_10_${menuId}`)
        .setLabel('➖ -10')
        .setStyle(ButtonStyle.Danger);

      const plusButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_plus_${menuId}`)
        .setLabel('➕')
        .setStyle(ButtonStyle.Success);

      const plusLargeButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_plus_10_${menuId}`)
        .setLabel('➕ +10')
        .setStyle(ButtonStyle.Success);

      const confirmButton = new ButtonBuilder()
        .setCustomId(`rifa_setup_confirm_${menuId}`)
        .setLabel('✅ Confirmar')
        .setStyle(ButtonStyle.Primary);

      const row1 = new ActionRowBuilder().addComponents(minusLargeButton, minusButton, plusButton, plusLargeButton);
      const row2 = new ActionRowBuilder().addComponents(confirmButton);

      return interaction.update({ embeds: [embed], components: [row1, row2] });
    }

    const raffle = raffles.get(raffleId);

    if (!raffle) {
      return interaction.reply({ content: '❌ Esta rifa não existe mais!', ephemeral: true });
    }

    if (action === 'buy') {
      const userCoins = getUserCoins(interaction.user.id);
      if (userCoins < raffle.ticketPrice) {
        return interaction.reply({ content: `❌ Você não tem moedas suficientes! Precisa de ${raffle.ticketPrice}`, ephemeral: true });
      }

      removeCoins(interaction.user.id, raffle.ticketPrice);
      raffle.participants.set(interaction.user.id, (raffle.participants.get(interaction.user.id) || 0) + 1);
      raffle.totalTickets++;
      raffle.pot += raffle.ticketPrice;

      const embed = new EmbedBuilder()
        .setTitle('🎟️ Ticket Comprado!')
        .setColor(0x00AA00)
        .setDescription(`✅ Você comprou 1 ticket por ${raffle.ticketPrice} moedas!\n\n📊 **Pote Atual:** ${raffle.pot} moedas\n🎯 **Seus Tickets:** ${raffle.participants.get(interaction.user.id)}`);

      await interaction.reply({ embeds: [embed], ephemeral: true });

      // Atualizar embed principal
      updateRaffleEmbed(interaction.client, raffle);

    } else if (action === 'info') {
      const participantList = Array.from(raffle.participants.entries())
        .map(([userId, tickets]) => `<@${userId}>: ${tickets}`)
        .slice(0, 10)
        .join('\n') || 'Nenhum participante ainda';

      const embed = new EmbedBuilder()
        .setTitle('📊 Informações da Rifa')
        .setColor(0xFF00FF)
        .addFields(
          { name: 'Criador', value: `<@${raffle.creator}>`, inline: true },
          { name: 'Preço/Ticket', value: `${raffle.ticketPrice} moedas`, inline: true },
          { name: 'Tickets Vendidos', value: `${raffle.totalTickets}`, inline: true },
          { name: 'Pote Total', value: `${raffle.pot} moedas`, inline: true },
          { name: 'Status', value: raffle.active ? '🟢 Ativa' : '🔴 Sorteada', inline: true },
          { name: 'Participantes', value: participantList, inline: false }
        );

      return interaction.reply({ embeds: [embed], ephemeral: true });

    } else if (action === 'draw') {
      if (interaction.user.id !== raffle.creator) {
        return interaction.reply({ content: '❌ Apenas o criador pode sortear!', ephemeral: true });
      }

      if (raffle.participants.size === 0) {
        return interaction.reply({ content: '❌ Nenhum participante na rifa!', ephemeral: true });
      }

      // Criar lista de participantes com pesos (quantidade de tickets)
      const participants = [];
      for (const [userId, tickets] of raffle.participants) {
        for (let i = 0; i < tickets; i++) {
          participants.push(userId);
        }
      }

      const winnerIndex = Math.floor(Math.random() * participants.length);
      const winnerId = participants[winnerIndex];

      raffle.active = false;
      addCoins(winnerId, raffle.pot);

      const embed = new EmbedBuilder()
        .setTitle('🏆 Rifa Sorteada!')
        .setColor(0xFFD700)
        .setDescription(`🎉 **Vencedor:** <@${winnerId}>\n\n💰 **Ganhos:** ${raffle.pot} moedas\n🎟️ **Total de Tickets:** ${raffle.totalTickets}\n👥 **Participantes:** ${raffle.participants.size}`);

      await interaction.update({ embeds: [embed], components: [] });

      // Enviar DM para o vencedor
      try {
        const user = await client.users.fetch(winnerId);
        const dmEmbed = new EmbedBuilder()
          .setTitle('🏆 Parabéns!')
          .setColor(0xFFD700)
          .setDescription(`Você ganhou em uma rifa!\n\n💰 **Prêmio:** ${raffle.pot} moedas\n🎟️ **Seu Ticket Sorteado:** ${raffle.participants.get(winnerId)} tickets`);
        await user.send({ embeds: [dmEmbed] });
      } catch (err) {}
    }
  }
};

async function updateRaffleEmbed(client, raffle) {
  try {
    if (!raffle.messageId || !raffle.channel) return;

    const channel = await client.channels.fetch(raffle.channel);
    if (!channel) return;

    const msg = await channel.messages.fetch(raffle.messageId);
    if (!msg) return;

    const embed = new EmbedBuilder()
      .setTitle('🎟️ Rifa')
      .setColor(0xFF00FF)
      .setDescription(`**Criada por:** <@${raffle.creator}>\n**Preço do Ticket:** ${raffle.ticketPrice} moedas\n**Tickets Vendidos:** ${raffle.totalTickets}\n**Pote:** ${raffle.pot} moedas`)
      .addFields(
        { name: '👥 Participantes', value: `${raffle.participants.size}`, inline: true },
        { name: '💰 Valor Médio', value: `${raffle.totalTickets > 0 ? Math.floor(raffle.pot / raffle.participants.size) : 0} moedas`, inline: true }
      );

    const buyButton = new ButtonBuilder()
      .setCustomId(`rifa_buy_${raffle.id}`)
      .setLabel('Comprar Ticket')
      .setStyle(ButtonStyle.Success)
      .setEmoji('🎟️');

    const infoButton = new ButtonBuilder()
      .setCustomId(`rifa_info_${raffle.id}`)
      .setLabel('Ver Info')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('📊');

    const drawButton = new ButtonBuilder()
      .setCustomId(`rifa_draw_${raffle.id}`)
      .setLabel('Sortear')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🎰')
      .setDisabled(!raffle.active);

    const row = new ActionRowBuilder().addComponents(buyButton, infoButton, drawButton);
    await msg.edit({ embeds: [embed], components: [row] });
  } catch (err) {
    console.log('Erro ao atualizar rifa:', err);
  }
}
