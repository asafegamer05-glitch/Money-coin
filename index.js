const { Client, GatewayIntentBits } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
  ]
});

client.on('ready', () => {
  console.log(`✅ Bot conectado como ${client.user.tag}!`);
  console.log(`📊 Estou em ${client.guilds.cache.size} servidor(es)`);
});

const token = process.env.DISCORD_TOKEN;

if (!token) {
  console.error('❌ ERRO: Token do Discord não encontrado!');
  process.exit(1);
}

client.login(token).catch(error => {
  console.error('❌ Erro ao fazer login:', error);
  process.exit(1);
});
