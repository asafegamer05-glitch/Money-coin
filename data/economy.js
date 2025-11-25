const fs = require('fs');
const path = require('path');
const filePath = path.join(__dirname, 'economy.json');

// mktodo-Lê o arquivo, cria se não existir
function readData() {
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, '{}');
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

// mktodo-Salva o arquivo
function writeData(data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// mktodo-Função que cria automaticamente variável do usuário se não existir
function getUserCoins(userId) {
  const data = readData();
  if (!data[userId]) data[userId] = 0; // mktodo-cria com 0 se não existir
  writeData(data);
  return data[userId];
}

// mktodo-Função pra adicionar ou remover moedas
function addCoins(userId, amount) {
  const data = readData();
  if (!data[userId]) data[userId] = 0; // mktodo-garante que exista
  data[userId] += amount;
  writeData(data);
}

// mktodo-Função pra setar moedas (admin)
function setCoins(userId, amount) {
  const data = readData();
  data[userId] = amount;
  writeData(data);
}

// mktodo-Função pra remover moedas
function removeCoins(userId, amount) {
  const data = readData();
  if (!data[userId]) data[userId] = 0;
  data[userId] -= amount;
  if (data[userId] < 0) data[userId] = 0;
  writeData(data);
}

// Money Mail System
function getMailbox(userId) {
  const data = readData();
  if (!data[userId]) data[userId] = 0;
  if (!data[`mailbox_${userId}`]) {
    data[`mailbox_${userId}`] = [];
    writeData(data);
  }
  return data[`mailbox_${userId}`];
}

function sendMail(fromUserId, fromUsername, toUserId, amount, message) {
  const data = readData();
  
  if (!data[`mailbox_${toUserId}`]) {
    data[`mailbox_${toUserId}`] = [];
  }
  
  const mailData = {
    id: Date.now(),
    from: fromUserId,
    fromUsername: fromUsername,
    amount: amount,
    message: message,
    timestamp: new Date().toISOString(),
    read: false
  };
  
  data[`mailbox_${toUserId}`].push(mailData);
  writeData(data);
}

function deleteMail(userId, mailId) {
  const data = readData();
  if (data[`mailbox_${userId}`]) {
    data[`mailbox_${userId}`] = data[`mailbox_${userId}`].filter(mail => mail.id !== mailId);
    writeData(data);
  }
}

function markMailAsRead(userId, mailId) {
  const data = readData();
  if (data[`mailbox_${userId}`]) {
    const mail = data[`mailbox_${userId}`].find(m => m.id === mailId);
    if (mail) {
      mail.read = true;
      writeData(data);
    }
  }
}

// mktodo-demorei 1 hora pra fazer o código todo glr
// asafgamer- parabéns mk
// rt- mk ficou mt bom
// luigi- slk mk tu é fera dms
// astro- vlwwww mk, finalmente alguém que sabe fazer código de economia 
// mktodo- vlw galera,tmj fml
module.exports = { getUserCoins, addCoins, setCoins, removeCoins, getMailbox, sendMail, deleteMail, markMailAsRead };