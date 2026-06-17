# Integrated WhatsApp Discord Bot

An automation bot that connects WhatsApp Groups with Discord Channels.

Messages sent in a selected WhatsApp Group will automatically be forwarded to a Discord Channel.

Supported message types:

- Text messages
- Images
- Documents
- Videos

Built with:

- WhatsApp Multi Device using Baileys
- Discord Bot using Discord.js

---

# Features

## WhatsApp Integration

- QR Code login support
- WhatsApp Multi Device support
- Automatic message forwarding
- Supports media forwarding:
  - Text
  - Images
  - Documents
  - Videos

## Discord Control

The bot can be controlled directly from Discord.

Available commands:

```
status
info
groups
setgroup
setchannel
```

Features:

- Check bot status
- Display active WhatsApp group
- Display available WhatsApp groups
- Change WhatsApp target group
- Change Discord destination channel

---

# Requirements

Before installing, make sure you have:

- Node.js v20 or newer
- WhatsApp account
- Discord Bot Application

---

# Installation

## 1. Clone Repository

```bash
git clone https://github.com/username/wa-discord-bot.git
```

Navigate into the project folder:

```bash
cd wa-discord-bot
```

---

## 2. Install Dependencies

Run:

```bash
npm install
```

---

# Configuration

Create a file:

```
config.json
```

You can copy it from:

```
config.example.json
```

Example:

```json
{
    "targetGroup": "",
    "channelId": ""
}
```

Configuration:

| Field | Description |
|---|---|
| targetGroup | WhatsApp Group ID |
| channelId | Discord Channel ID |

---

# Discord Bot Setup

## 1. Create Discord Application

Open:

https://discord.com/developers/applications

Create:

```
New Application
```

Then:

```
Bot
↓
Add Bot
```

---

## 2. Enable Gateway Intent

Go to:

```
Bot
```

Enable:

```
MESSAGE CONTENT INTENT
```

This permission is required so the bot can read Discord commands.

---

## 3. Invite Bot to Your Server

Go to:

```
OAuth2
↓
URL Generator
```

Select:

Scopes:

```
bot
```

Permissions:

```
View Channels
Send Messages
Read Message History
```

Invite the bot.

---

# Environment Variables

Do not store your Discord token directly inside the source code.

Create:

```
.env
```

Example:

```env
DISCORD_TOKEN=YOUR_DISCORD_TOKEN
```

Add `.env` to:

```
.gitignore
```

to prevent accidentally uploading secrets.

---

# Running the Bot

Start the bot:

```bash
node index.js
```

Expected output:

```
Discord ready

Connection: connecting

Connection: open

✅ Connected!
```

A WhatsApp QR Code will appear.

Scan it using:

```
WhatsApp
→ Settings
→ Linked Devices
→ Link a Device
```

After successful login:

```
Loaded X groups
```

means WhatsApp is connected.

---

# WhatsApp Group Setup

## Find Available Groups

Mention the bot in Discord:

```
@Bot groups
```

Example output:

```
1. My WhatsApp Group

120363xxxxxxxx@g.us
```

The ID is used to select the target group.

---

## Set Target WhatsApp Group

Command:

```
@Bot setgroup GROUP_ID
```

Example:

```
@Bot setgroup 120363401228756564@g.us
```

The configuration will automatically be saved.

---

# Discord Channel Setup

Enable Developer Mode:

```
Discord Settings
→ Advanced
→ Developer Mode
```

Right click your Discord channel:

```
Copy Channel ID
```

Then:

```
@Bot setchannel CHANNEL_ID
```

Example:

```
@Bot setchannel 1416389792496881781
```

---

# Commands

## status

Check bot connection status.

```
@Bot status
```

Example:

```
Status : Online
WA     : Connected
Discord: Connected
```

---

## info

Display current configuration.

```
@Bot info
```

Example:

```
Group Name : Example Group
Group ID   : 120363xxxx@g.us
Channel ID : xxxxxxxxx
```

---

## groups

Display all WhatsApp groups available.

```
@Bot groups
```

Example:

```
Example Group
120363xxxx@g.us
```

---

## setgroup

Change the monitored WhatsApp group.

```
@Bot setgroup <group_id>
```

Example:

```
@Bot setgroup 120363401228756564@g.us
```

---

## setchannel

Change the Discord destination channel.

```
@Bot setchannel <channel_id>
```

Example:

```
@Bot setchannel 1416389792496881781
```

---

# Project Structure

```
wa-discord-bot
│
├── index.js
├── config.json
├── config.example.json
├── package.json
├── package-lock.json
│
├── auth/
│   └── WhatsApp session files
│
└── README.md
```

---

# Security Warning

Never upload these files:

```
auth/
config.json
.env
```

They contain sensitive information:

| File | Contains |
|-|-|
| auth/ | WhatsApp login session |
| config.json | Personal configuration |
| .env | Discord Bot Token |

---

# Troubleshooting

## WhatsApp Connection Failure (401)

Possible causes:

- WhatsApp session expired
- Logged in on another device
- Corrupted authentication folder


Solution:

Delete:

```
auth/
```

Then restart:

```bash
node index.js
```

Scan the QR Code again.

---

## Discord Bot Does Not Respond

Check:

- Message Content Intent is enabled
- Bot has required permissions
- Discord token is correct

---

# License

Free to use and modify.

Created by Alfonsus
