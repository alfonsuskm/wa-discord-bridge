import "dotenv/config"
import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    downloadMediaMessage
} from "baileys"
import qrcode from "qrcode-terminal"
import {
    Client,
    GatewayIntentBits,
    AttachmentBuilder
} from "discord.js"
import fs from "fs"

let config = JSON.parse(
    fs.readFileSync("./config.json")
)

function saveConfig() {
    fs.writeFileSync(
        "./config.json",
        JSON.stringify(config, null, 4)
    )
}

console.log(`
=====================================
 Integrated Wa Discord Bot
 Made by Alfonsus
=====================================
 Group   : ${config.targetGroup}
 Channel : ${config.channelId}
=====================================
`)
let channel
let reconnecting = false
let sock
let waConnected = false
let groupCache = {}
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
})
client.once("clientReady", async () => {
    channel = await client.channels.fetch(config.channelId)
    console.log("Discord siap")
})
client.on("messageCreate", async (message) => {
    if (message.author.bot) return

    if (!message.mentions.has(client.user)) return

    const content = message.content
        .replace(`<@${client.user.id}>`, "")
        .trim()
        .toLowerCase()

    if (content.startsWith("setgroup ")) {

        const newGroup = content
            .replace("setgroup ", "")
            .trim()

        config.targetGroup = newGroup
        saveConfig()

        await message.reply(`
\`\`\`
Group berhasil diubah

${newGroup}
\`\`\`
`)
        return
    }

    if (content.startsWith("setchannel ")) {

        const newChannel = content
            .replace("setchannel ", "")
            .trim()

        config.channelId = newChannel

        saveConfig()

        channel = await client.channels.fetch(
            config.channelId
        )

        await message.reply(`
\`\`\`
Channel berhasil diubah

${newChannel}
\`\`\`
`)
        return
    }
if (!sock || !waConnected) {
    await message.reply(`
\`\`\`
WhatsApp belum terhubung
\`\`\`
`)
    return
}
    switch (content) {

        case "status":
    await message.reply(`
\`\`\`
Status : Online
WA     : ${waConnected ? "Connected" : "Disconnected"}
Discord: Connected
\`\`\`
`)
break

case "info":

let groupName = "Tidak diketahui"

try {
    const group =
        groupCache[config.targetGroup]

    groupName =
        group?.subject || "Tidak diketahui"
}
catch {}

    await message.reply(`
\`\`\`
=================================
Nama Grup : ${groupName}
Group ID  : ${config.targetGroup}
Channel ID: ${config.channelId}
=================================
\`\`\`
`)
 break
case "groups":

    if (!waConnected) {
        await message.reply("WhatsApp belum terhubung")
        return
    }

    if (!Object.keys(groupCache).length) {
        await message.reply("Group cache kosong")
        return
    }

    const groups = Object.values(groupCache)

    const result = groups
        .map((g, i) =>
            `${i + 1}. ${g.subject}\n${g.id}`
        )
        .join("\n\n")

    await message.reply({
    files: [{
        attachment: Buffer.from(result),
        name: "groups.txt"
    }]
})

    break

        default:
            await message.reply(`
\`\`\`
Integrated WA Discord Bot
Made by Alfonsus

Command:
status
info
groups
setgroup <group_id>
setchannel <channel_id>
\`\`\`
`)
    }
})
await client.login(process.env.DISCORD_TOKEN)

async function connect() {
    const { state, saveCreds } =
        await useMultiFileAuthState("auth")
sock = makeWASocket({
    auth: state,
    syncFullHistory: false,
    markOnlineOnConnect: false,
    fireInitQueries: false
})
    sock.ev.on("creds.update", saveCreds)

sock.ev.on("connection.update", async (update) => {
    const { connection, qr, lastDisconnect } = update

    if (qr) {
        qrcode.generate(qr, { small: true })
    }

    console.log("Connection:", connection)
    if (connection === "open") {
    console.log("✅ Connected!")
    waConnected = true

    try {
        groupCache =
            await sock.groupFetchAllParticipating()

        console.log(
            `Loaded ${Object.keys(groupCache).length} groups`
        )
    }
    catch (err) {
        console.error(
            "Gagal load group:",
            err.message
        )
        }
    }

    if (connection === "close") {
        waConnected = false
    const shouldReconnect =
        lastDisconnect?.error?.output?.statusCode !==
        DisconnectReason.loggedOut

    console.log(
    "❌ Closed:",
    lastDisconnect?.error
)

    if (shouldReconnect && !reconnecting) {
    reconnecting = true

    console.log("🔄 Reconnecting...")

    setTimeout(() => {
        reconnecting = false
        connect()
    }, 5000)
}
}
})



sock.ev.on("messages.upsert", async ({ messages }) => {
    try {
        const msg = messages?.[0]

        if (
            !msg?.message ||
            msg.key.remoteJid !== config.targetGroup
        ) return
        const age =
            Date.now() / 1000 -
            Number(msg.messageTimestamp)

        if (age > 30) return
        const sender = msg.pushName || "Unknown"

        let content = null
        let attachment = null

        // TEXT
        const text =
            msg.message.conversation ||
            msg.message.extendedTextMessage?.text

        if (text) {
            content =
`\
\`\`\`
Pengirim : ${sender}
Tipe     : Pesan
\`\`\`

${text}`
        }

        // IMAGE
        else if (msg.message.imageMessage) {
            const buffer = await downloadMediaMessage(
                msg,
                "buffer",
                {},
                {}
            )

            attachment = new AttachmentBuilder(buffer, {
                name: "image.jpg"
            })

            content =
`\
\`\`\`
Pengirim : ${sender}
Tipe     : Gambar
Caption  : ${msg.message.imageMessage.caption || "-"}
\`\`\``
        }

        // DOCUMENT
        else if (msg.message.documentMessage) {
            const fileName =
                msg.message.documentMessage.fileName || "file"

            const buffer = await downloadMediaMessage(
                msg,
                "buffer",
                {},
                {}
            )

            attachment = new AttachmentBuilder(buffer, {
                name: fileName
            })

            content =
`\
\`\`\`
Pengirim : ${sender}
Tipe     : Dokumen
Nama File: ${fileName}
\`\`\``
        }

        // VIDEO
        else if (msg.message.videoMessage) {
            const buffer = await downloadMediaMessage(
                msg,
                "buffer",
                {},
                {}
            )

            attachment = new AttachmentBuilder(buffer, {
                name: "video.mp4"
            })

            content =
`\
\`\`\`
Pengirim : ${sender}
Tipe     : Video
\`\`\``
        }

        if (!content) return
        if (!channel) return
        await channel.send({
            content,
            ...(attachment && { files: [attachment] })
        })

        console.log("Terkirim:", sender)

    } catch (err) {
        console.error(err)
    }
})
}
connect()