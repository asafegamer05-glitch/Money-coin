const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getUserCoins, addCoins, removeCoins, setCoins } = require('../data/economy.js');
const fs = require('fs');
const path = require('path');

const OWNER_ID = '1257311678891163722';
const cooldownPath = path.join(__dirname, '../data/dailyCooldown.json');
const workCooldownPath = path.join(__dirname, '../data/workCooldown.json');

function readCooldown() {
  if (!fs.existsSync(cooldownPath)) fs.writeFileSync(cooldownPath, '{}');
  return JSON.parse(fs.readFileSync(cooldownPath, 'utf8'));
}

function writeCooldown(data) {
  fs.writeFileSync(cooldownPath, JSON.stringify(data, null, 2));
}

function readWorkCooldown() {
  if (!fs.existsSync(workCooldownPath)) fs.writeFileSync(workCooldownPath, '{}');
  return JSON.parse(fs.readFileSync(workCooldownPath, 'utf8'));
}

function writeWorkCooldown(data) {
  fs.writeFileSync(workCooldownPath, JSON.stringify(data, null, 2));
}

module.exports = {
  name: 'admin',
  aliases: ['adm', 'painel'],
  description: 'Painel de administração (apenas para o dono)',
  
  execute(message, args) {
    if (message.author.id !== OWNER_ID) {
      return message.reply('❌ Você não tem permissão para usar este comando!');
    }

    const embed = new EmbedBuilder()
      .setTitle('👑 Painel de Administração')
      .setColor(0xFFD700)
      .setDescription('Selecione uma ação usando os botões abaixo:')
      .addFields(
        { name: '💰 Dar Dinheiro', value: 'Use: `C!admin give @user valor`', inline: false },
        { name: '💸 Remover Dinheiro', value: 'Use: `C!admin remove @user valor`', inline: false },
        { name: '🔄 Resetar Daily', value: 'Use: `C!admin resetdaily @user`', inline: false },
        { name: '💼 Resetar Work', value: 'Use: `C!admin workcooldown @user`', inline: false },
        { name: '📊 Ver Saldo', value: 'Use: `C!admin saldo @user`', inline: false },
        { name: '⚙️ Setar Saldo', value: 'Use: `C!admin set @user valor`', inline: false }
      )
      .setFooter({
        text: `Admin: ${message.author.username}`,
        iconURL: message.author.displayAvatarURL()
      })
      .setTimestamp();

    const subCommand = args[0];
    
    if (!subCommand) {
      return message.reply({ embeds: [embed] });
    }

    const targetUser = message.mentions.users.first();
    const amount = parseInt(args[2]);

    switch(subCommand.toLowerCase()) {
      case 'give':
      case 'dar':
        if (!targetUser || !amount) {
          return message.reply('❌ Use: `C!admin give @user valor`');
        }
        
        addCoins(targetUser.id, amount);
        const newBalance = getUserCoins(targetUser.id);
        
        const giveEmbed = new EmbedBuilder()
          .setTitle('✅ Dinheiro Adicionado!')
          .setColor(0x00ff00)
          .setDescription(`Você deu **${amount} moedas** para ${targetUser}`)
          .addFields(
            { name: '💰 Novo Saldo', value: `${newBalance} moedas`, inline: true }
          )
          .setTimestamp();
        
        return message.reply({ embeds: [giveEmbed] });

      case 'remove':
      case 'remover':
        if (!targetUser || !amount) {
          return message.reply('❌ Use: `C!admin remove @user valor`');
        }
        
        removeCoins(targetUser.id, amount);
        const balanceAfterRemove = getUserCoins(targetUser.id);
        
        const removeEmbed = new EmbedBuilder()
          .setTitle('✅ Dinheiro Removido!')
          .setColor(0xff6600)
          .setDescription(`Você removeu **${amount} moedas** de ${targetUser}`)
          .addFields(
            { name: '💰 Novo Saldo', value: `${balanceAfterRemove} moedas`, inline: true }
          )
          .setTimestamp();
        
        return message.reply({ embeds: [removeEmbed] });

      case 'resetdaily':
      case 'resetar':
        if (!targetUser) {
          return message.reply('❌ Use: `C!admin resetdaily @user`');
        }
        
        const cooldown = readCooldown();
        delete cooldown[targetUser.id];
        writeCooldown(cooldown);
        
        const resetEmbed = new EmbedBuilder()
          .setTitle('✅ Daily Resetado!')
          .setColor(0x00ffff)
          .setDescription(`O cooldown do daily de ${targetUser} foi resetado!`)
          .setTimestamp();
        
        return message.reply({ embeds: [resetEmbed] });

      case 'workcooldown':
      case 'resetwork':
        if (!targetUser) {
          return message.reply('❌ Use: `C!admin workcooldown @user`');
        }
        
        const workCooldown = readWorkCooldown();
        delete workCooldown[targetUser.id];
        writeWorkCooldown(workCooldown);
        
        const workResetEmbed = new EmbedBuilder()
          .setTitle('✅ Work Resetado!')
          .setColor(0xffaa00)
          .setDescription(`O cooldown do work de ${targetUser} foi resetado!`)
          .setTimestamp();
        
        return message.reply({ embeds: [workResetEmbed] });

      case 'saldo':
      case 'balance':
        if (!targetUser) {
          return message.reply('❌ Use: `C!admin saldo @user`');
        }
        
        const userBalance = getUserCoins(targetUser.id);
        
        const balanceEmbed = new EmbedBuilder()
          .setTitle('📊 Saldo do Usuário')
          .setColor(0x3498db)
          .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
          .addFields(
            { name: '👤 Usuário', value: targetUser.tag, inline: true },
            { name: '💰 Saldo', value: `${userBalance} moedas`, inline: true }
          )
          .setTimestamp();
        
        return message.reply({ embeds: [balanceEmbed] });

      case 'set':
      case 'setar':
        if (!targetUser || !amount) {
          return message.reply('❌ Use: `C!admin set @user valor`');
        }
        
        setCoins(targetUser.id, amount);
        
        const setEmbed = new EmbedBuilder()
          .setTitle('✅ Saldo Definido!')
          .setColor(0x9b59b6)
          .setDescription(`O saldo de ${targetUser} foi definido para **${amount} moedas**`)
          .setTimestamp();
        
        return message.reply({ embeds: [setEmbed] });

      default:
        return message.reply({ embeds: [embed] });
    }
  }
};
