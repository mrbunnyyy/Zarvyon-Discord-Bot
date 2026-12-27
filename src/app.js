require('dotenv').config();
const {
 Client,GatewayIntentBits,Partials,ActionRowBuilder,ButtonBuilder,ButtonStyle,
 ModalBuilder,TextInputBuilder,TextInputStyle,ChannelSelectMenuBuilder,ChannelType,
 EmbedBuilder
}=require('discord.js');
const fs=require('node:fs'),path=require('node:path');
const TOKEN=process.env.DISCORD_TOKEN,OWNER=process.env.OWNER_ID;
if(!TOKEN||!OWNER){console.error('Set DISCORD_TOKEN and OWNER_ID in .env');process.exit(1);}
const file=path.join(__dirname,'..','data','zarvyon.json');
fs.mkdirSync(path.dirname(file),{recursive:true});
const defaults={reaction:{on:false,emoji:'⭐',xp:15,givers:[]},question:{on:false,channel:null,emoji:'✅',xp:25,reviewers:[]},commands:{xp:true,level:true},guilds:{}};
let db;try{db={...defaults,...JSON.parse(fs.readFileSync(file))}}catch{db=structuredClone(defaults)}
const save=()=>fs.writeFileSync(file,JSON.stringify(db,null,2));
const owner=id=>id===OWNER, reviewer=id=>owner(id)||db.question.reviewers.includes(id);
const gd=id=>(db.guilds[id]??={users:{},questions:[]});
const ud=(g,u)=>(gd(g).users[u]??={xp:0,last:0,awarded:[]});
const level=x=>Math.floor(Math.sqrt(Math.max(0,x)/100));
const next=l=>(l+1)*(l+1)*100;
const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,GatewayIntentBits.GuildMessages,GatewayIntentBits.MessageContent,GatewayIntentBits.GuildMessageReactions],partials:[Partials.Message,Partials.Channel,Partials.Reaction,Partials.User]});
function profile(member,guild){
 const u=ud(guild.id,member.id),l=level(u.xp),start=l*l*100,need=next(l)-start;
 const rank=Object.entries(gd(guild.id).users).sort((a,b)=>b[1].xp-a[1].xp).findIndex(x=>x[0]===member.id)+1;
 const n=Math.max(0,Math.min(10,Math.floor((u.xp-start)/need*10)));
 return new EmbedBuilder().setColor(0xC69B43).setAuthor({name:member.user.username+' • ZARVYON',iconURL:member.displayAvatarURL()}).setThumbnail(member.displayAvatarURL({size:256}))
 .addFields({name:'Level',value:String(l),inline:true},{name:'Server Rank',value:'#'+(rank||1),inline:true},{name:'Total XP',value:u.xp.toLocaleString()+' XP',inline:true},{name:'Next Level',value:'▰'.repeat(n)+'▱'.repeat(10-n)+'\n'+(u.xp-start)+' / '+need+' XP',inline:false},{name:'Level Role',value:member.roles.highest?.name||'No level role',inline:false})
 .setFooter({text:'ZARVYON • BUILDING THE FUTURE'});
}
function panel(){
 const e=new EmbedBuilder().setColor(0xC69B43).setTitle('ZARVYON CONTROL CENTER').setDescription('**BUILDING THE FUTURE**\nConfigure XP and question rewards.')
 .addFields({name:'Reaction XP',value:`${db.reaction.on?'ON':'OFF'} • ${db.reaction.emoji} • ${db.reaction.xp} XP`,inline:true},{name:'Question Reward',value:`${db.question.on?'ON':'OFF'} • ${db.question.xp} XP`,inline:true},{name:'Question Channel',value:db.question.channel?`<#${db.question.channel}>`:'Not selected'},{name:'Member Commands',value:`!xp ${db.commands.xp?'ON':'OFF'} • !level ${db.commands.level?'ON':'OFF'}`});
 const rows=[
 new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('z_react').setLabel('Reaction XP').setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId('z_qchannel').setLabel('Question Channel').setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId('z_qsettings').setLabel('Question Rewards').setStyle(ButtonStyle.Primary)),
 new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('z_toggle_xp').setLabel('Toggle !xp').setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId('z_toggle_level').setLabel('Toggle !level').setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId('z_answers').setLabel('Answer Review').setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId('z_refresh').setLabel('Refresh').setStyle(ButtonStyle.Success))];
 return {embeds:[e],components:rows};
}
client.once('ready',()=>{client.user.setActivity('BUILDING THE FUTURE');console.log('ZARVYON online: '+client.user.tag)});
client.on('messageCreate',async m=>{
 if(!m.guild||m.author.bot)return;
 const u=ud(m.guild.id,m.author.id);
 if(Date.now()-u.last>60000){u.xp+=5;u.last=Date.now();save();}
 if(db.question.on&&db.question.channel){
  const selected=m.channel.id===db.question.channel;
  const thread=m.channel.isThread()&&m.channel.parentId===db.question.channel;
  if((selected||thread)&&!m.reference){
   const q=gd(m.guild.id).questions;
   if(!q.some(x=>x.id===m.id))q.push({id:m.id,channel:m.channel.id,author:m.author.id,replies:0,replyAuthors:{},awarded:[]});
   gd(m.guild.id).questions=q.slice(-100);save();
  }
  if(m.reference){
   const q=gd(m.guild.id).questions.find(x=>x.id===m.reference.messageId);
   if(q&&q.author!==m.author.id){q.replies=(q.replies||0)+1;q.replyAuthors??={};q.replyAuthors[m.author.id]=(q.replyAuthors[m.author.id]||0)+1;save();}
  }
 }
 if(!m.content.startsWith('!'))return;
 const [c,...args]=m.content.slice(1).trim().split(/\s+/),cmd=(c||'').toLowerCase();
 if(cmd==='zarvyon'){if(!owner(m.author.id))return m.reply('Owner access only.');return m.reply(panel());}
 if(cmd==='xp'||cmd==='level'){
  if(!db.commands[cmd])return m.reply('This command is disabled.');
  const member=m.mentions.members.first()||m.member;return m.reply({embeds:[profile(member,m.guild)]});
 }
 if(cmd==='answers'){
  if(!reviewer(m.author.id))return m.reply('You cannot review answers.');
  const qs=gd(m.guild.id).questions.slice(-15).reverse();
  return m.reply({embeds:[new EmbedBuilder().setColor(0xC69B43).setTitle('ZARVYON • Question Review').setDescription(qs.map((q,i)=>`${i+1}. <#${q.channel}> • [Open](https://discord.com/channels/${m.guild.id}/${q.channel}/${q.id}) • ${q.replies} replies`).join('\n')||'No tracked questions.').setFooter({text:'React to an answer with the configured mark emoji to award XP.'})]});
 }
});
const matches=(r,e)=>r.emoji.id?r.emoji.id===e:r.emoji.name===e;
client.on('messageReactionAdd',async(r,user)=>{
 if(user.bot)return;if(r.partial)await r.fetch().catch(()=>null);
 const m=r.message;if(!m.guild||!m.author||m.author.bot)return;
 if(db.reaction.on&&(owner(user.id)||db.reaction.givers.includes(user.id))&&matches(r,db.reaction.emoji)&&m.author.id!==user.id){
  ud(m.guild.id,m.author.id).xp+=db.reaction.xp;save();
  await m.channel.send(`⭐ ${m.author} received **${db.reaction.xp} XP** from a ZARVYON reward.`).catch(()=>{});
 }
 if(db.question.on&&reviewer(user.id)&&matches(r,db.question.emoji)){
  const q=gd(m.guild.id).questions.find(x=>x.id===m.reference?.messageId||x.id===m.channel.id);
  if(!q||q.awarded.includes(m.id)||m.author.id===q.author)return;
  q.awarded.push(m.id);ud(m.guild.id,m.author.id).xp+=db.question.xp;save();
  await m.reply(`# Answered\n-# Answered By ${m.author}\nMarked By <@${user.id}>`).catch(()=>{});
 }
});
client.on('interactionCreate',async i=>{
 if(!i.isButton()&&!i.isModalSubmit()&&!i.isChannelSelectMenu())return;
 if(!owner(i.user.id)&&!reviewer(i.user.id))return i.reply({content:'Not authorized.',ephemeral:true}).catch(()=>{});
 if(i.isButton()){
  if(i.customId==='z_refresh')return i.update(panel());
  if(i.customId==='z_react'||i.customId==='z_qsettings'){
   const reaction=i.customId==='z_react',modal=new ModalBuilder().setCustomId(reaction?'z_m_react':'z_m_question').setTitle(reaction?'Reaction XP':'Question Rewards');
   modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('emoji').setLabel(reaction?'Reward emoji':'Mark-answer emoji').setStyle(TextInputStyle.Short).setRequired(true).setValue(reaction?db.reaction.emoji:db.question.emoji)),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('xp').setLabel('XP amount').setStyle(TextInputStyle.Short).setRequired(true).setValue(String(reaction?db.reaction.xp:db.question.xp))));
   if(!reaction)modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('reviewers').setLabel('Reviewer IDs, comma-separated').setStyle(TextInputStyle.Short).setRequired(false).setValue(db.question.reviewers.join(','))));
   return i.showModal(modal);
  }
  if(i.customId==='z_qchannel'){
   const row=new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId('z_qchannel_select').setPlaceholder('Choose question channel').setChannelTypes(ChannelType.GuildText,ChannelType.GuildForum).setMinValues(1).setMaxValues(1));
   return i.reply({content:'Select the channel where questions are posted:',components:[row],ephemeral:true});
  }
  if(i.customId==='z_answers'){
   const qs=gd(i.guildId).questions.slice(-15).reverse();
   const counts={};for(const q of gd(i.guildId).questions){for(const [uid,n] of Object.entries(q.replyAuthors||{}))counts[uid]=(counts[uid]||0)+n;}
   const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([uid,n],idx)=>`${idx+1}. <@${uid}> — ${n} replies`).join('\\n')||'No replies counted yet.';
   const list=qs.map((q,idx)=>`${idx+1}. <#${q.channel}> • [Question](https://discord.com/channels/${i.guildId}/${q.channel}/${q.id}) • ${q.replies||0} replies`).join('\\n')||'No tracked questions.';
   return i.reply({embeds:[new EmbedBuilder().setColor(0xC69B43).setTitle('ZARVYON • Answer Review').addFields({name:'Most active answerers',value:top},{name:'Recent questions',value:list.slice(0,1024)})],ephemeral:true});
  }
  if(i.customId==='z_toggle_xp'||i.customId==='z_toggle_level'){const k=i.customId.endsWith('xp')?'xp':'level';db.commands[k]=!db.commands[k];save();return i.update({content:`!${k} ${db.commands[k]?'enabled':'disabled'}.`,embeds:[],components:[]});}
 }
 if(i.isChannelSelectMenu()){db.question.channel=i.values[0];db.question.on=true;save();return i.update({content:`Question rewards enabled in <#${i.values[0]}>.`,components:[]});}
 if(i.isModalSubmit()){
  const reaction=i.customId==='z_m_react',emoji=i.fields.getTextInputValue('emoji').trim(),xp=Number(i.fields.getTextInputValue('xp'));
  if(!emoji||!Number.isInteger(xp)||xp<1||xp>100000)return i.reply({content:'Enter a valid emoji and XP amount (1–100000).',ephemeral:true});
  if(reaction){db.reaction={...db.reaction,emoji,xp,on:true};}
  else{db.question.emoji=emoji;db.question.xp=xp;db.question.reviewers=i.fields.getTextInputValue('reviewers').split(',').map(x=>x.trim()).filter(Boolean);db.question.on=Boolean(db.question.channel);}
  save();return i.reply({content:'ZARVYON settings saved.',ephemeral:true});
 }
});
client.login(TOKEN);
